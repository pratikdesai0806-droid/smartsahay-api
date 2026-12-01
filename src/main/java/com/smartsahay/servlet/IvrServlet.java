package com.smartsahay.servlet;

import com.google.gson.JsonParseException;
import com.smartsahay.dao.RuleDAO;
import com.smartsahay.dao.SchemeDAO;
import com.smartsahay.model.EligibilityRequest;
import com.smartsahay.model.EligibilityResult;
import com.smartsahay.model.Scheme;
import com.smartsahay.model.SchemeRule;
import com.smartsahay.service.EligibilityService;
import com.smartsahay.service.IvrService;
import com.smartsahay.util.JsonUtil;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Simulated-IVR endpoints used by the keypad demo page.
 *
 *   GET  /api/ivr/menu                              main menu (1 = Central, 2 = Karnataka state)
 *   GET  /api/ivr/menu?group=1&page=0               schemes of a group, 8 per page (9 = more, 0 = back)
 *   GET  /api/ivr/scheme?group=1&page=0&digits=3    spoken summary of one scheme + structured card data
 *   POST /api/ivr/eligibility                       JSON body of keypad answers -> spoken result + matched list
 *
 * Add lang=kn as a query parameter (also on the POST, e.g. /api/ivr/eligibility?lang=kn) for Kannada text;
 * omit it or use lang=en for English.
 */
@WebServlet("/api/ivr/*")
public class IvrServlet extends HttpServlet {

    private final SchemeDAO schemeDao = new SchemeDAO();
    private final RuleDAO ruleDao = new RuleDAO();
    private final EligibilityService eligibilityService = new EligibilityService();
    private final IvrService ivr = new IvrService();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String path = req.getPathInfo();
        if (!"/menu".equals(path) && !"/scheme".equals(path)) {
            JsonUtil.error(resp, 404, "Not found");
            return;
        }
        String lang = langParam(req);   // "kn" or null (English)
        try {
            List<Scheme> all = schemeDao.findAll(null, null, null, lang);
            if ("/menu".equals(path)) {
                menu(req, resp, all, lang);
            } else {
                scheme(req, resp, all, lang);
            }
        } catch (SQLException e) {
            getServletContext().log("IVR menu lookup failed", e);
            JsonUtil.error(resp, 500, "Internal server error");
        }
    }

    private void menu(HttpServletRequest req, HttpServletResponse resp, List<Scheme> all, String lang)
            throws IOException {
        if (req.getParameter("group") == null) {
            speak(resp, ivr.mainMenu(all, lang), lang);
            return;
        }
        IvrService.Menu sub = ivr.schemeMenu(all, intParam(req, "group", -1), intParam(req, "page", 0), lang);
        if (sub == null) {
            IvrService.Menu main = ivr.mainMenu(all, lang);
            main.setText(ivr.unavailablePrefix(lang) + main.getText());
            speak(resp, main, lang);
            return;
        }
        speak(resp, sub, lang);
    }

    private void scheme(HttpServletRequest req, HttpServletResponse resp, List<Scheme> all, String lang)
            throws IOException, SQLException {
        Scheme picked = ivr.pick(all, intParam(req, "group", -1), intParam(req, "page", 0), req.getParameter("digits"));
        if (picked == null) {
            speak(resp, ivr.invalidKeySpeech(lang), lang);
            return;
        }
        Scheme detail = schemeDao.findBySlug(picked.getSlug(), lang);
        if (detail == null) {
            speak(resp, ivr.schemeNotFoundSpeech(lang), lang);
            return;
        }

        Map<String, Object> payload = basePayload(ivr.schemeSpeech(detail, lang), "SCHEME_INFO", lang);
        payload.put("scheme", ivr.summarizeScheme(detail, true, lang));
        JsonUtil.send(resp, 200, payload);
    }

    /** "kn" when the request asks for Kannada, otherwise null (English, no translation lookup). */
    private static String langParam(HttpServletRequest req) {
        String l = req.getParameter("lang");
        return (l != null && IvrService.isKn(l.trim())) ? "kn" : null;
    }

    private static int intParam(HttpServletRequest req, String name, int fallback) {
        String v = req.getParameter(name);
        if (v == null) return fallback;
        try {
            return Integer.parseInt(v.trim());
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!"/eligibility".equals(req.getPathInfo())) {
            JsonUtil.error(resp, 404, "Not found");
            return;
        }
        IvrService.Answers answers;
        try {
            answers = JsonUtil.read(req, IvrService.Answers.class);
        } catch (JsonParseException e) {
            JsonUtil.error(resp, 400, "Request body is not valid JSON");
            return;
        }
        String lang = langParam(req);   // "kn" or null (English)
        if (ivr.validate(answers) != null) {
            speak(resp, ivr.badInputSpeech(lang), lang);
            return;
        }
        EligibilityRequest request = ivr.toRequest(answers);
        try {
            // Kannada names/descriptions come from scheme_translations; matching uses rules only, so results are the same.
            List<Scheme> schemes = schemeDao.findAll(null, null, null, lang);
            Map<Integer, SchemeRule> rules = ruleDao.findAll();
            EligibilityResult result = eligibilityService.check(request, schemes, rules);

            Map<String, Object> payload = basePayload(ivr.eligibilitySpeech(result, lang), "ELIGIBILITY_RESULTS", lang);
            payload.put("results", ivr.summarizeEligibility(result, lang));
            payload.put("farmer_inputs", ivr.formatAnswers(answers, lang));
            JsonUtil.send(resp, 200, payload);
        } catch (SQLException e) {
            getServletContext().log("IVR eligibility failed", e);
            JsonUtil.error(resp, 500, "Internal server error");
        }
    }

    private Map<String, Object> basePayload(String text, String mode) {
        return basePayload(text, mode, null);
    }

    /** "lang" tells the browser which voice to use ("kn-IN" vs "en-IN"). */
    private Map<String, Object> basePayload(String text, String mode, String lang) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("gather_prompt", Map.of("text", text));
        map.put("max_input_digits", 1);
        map.put("mode", mode);
        map.put("lang", lang == null ? "en" : lang);
        return map;
    }

    private void speak(HttpServletResponse resp, String text) throws IOException {
        speak(resp, text, null);
    }

    private void speak(HttpServletResponse resp, String text, String lang) throws IOException {
        JsonUtil.send(resp, 200, basePayload(text, "MENU", lang));
    }

    private void speak(HttpServletResponse resp, IvrService.Menu menu, String lang) throws IOException {
        Map<String, Object> payload = basePayload(menu.getText(), "MENU", lang);
        payload.put("level", menu.getLevel());
        payload.put("options", menu.getOptions());
        JsonUtil.send(resp, 200, payload);
    }
}