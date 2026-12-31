package com.puppypro.english;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Vỏ Android: mở giao diện trong assets, nối giọng đọc và nhận dạng giọng nói của máy. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int ASK_HEAR = 1, ASK_WEB = 2;
    private WebView web;
    private FrameLayout root;
    private TextToSpeech tts;
    private boolean ttsOk, ttsTried;
    private SpeechRecognizer sr;
    private PermissionRequest webAsk;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        root = new FrameLayout(this);
        root.setBackgroundColor(0xFFEEF4FB);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        // Android 15 vẽ tràn viền: chừa chỗ cho thanh trạng thái, thanh điều hướng và bàn phím
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets i) {
                v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
                return i.consumeSystemWindowInsets();
            }
        });
        setContentView(root);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "PuppyNative");
        web.setWebViewClient(new Local());
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                for (String x : r.getResources()) {
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x) && HOST.equals(r.getOrigin().getHost())) {
                        if (micOk()) r.grant(new String[]{x});
                        else { webAsk = r; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, ASK_WEB); }
                        return;
                    }
                }
                r.deny();
            }
        });
        startTts();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** Chỉ phục vụ tệp trong assets, chặn mọi kết nối khác. */
    private class Local extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String scheme = r.getUrl().getScheme();
            if ("blob".equals(scheme) || "data".equals(scheme)) return null;
            String p = r.getUrl().getPath();
            if (HOST.equals(r.getUrl().getHost()) && p != null && p.length() > 1) {
                try { return new WebResourceResponse(mime(p), p.endsWith(".woff2") ? null : "utf-8", getAssets().open(p.substring(1))); }
                catch (IOException e) { /* không có tệp: trả 404 bên dưới */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !url.startsWith("https://" + HOST + "/"); }
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "text/plain";
    }

    /* ---- Cầu nối JavaScript ---- */
    private class Bridge {
        @JavascriptInterface public void call(final String json) {
            runOnUiThread(new Runnable() { @Override public void run() {
                try { handle(new JSONObject(json)); } catch (JSONException e) { /* bỏ qua lệnh sai định dạng */ }
            } });
        }
    }

    private void handle(JSONObject m) throws JSONException {
        String c = m.getString("c");
        if ("say".equals(c)) say(m);
        else if ("stop".equals(c)) { if (tts != null) tts.stop(); }
        else if ("hear".equals(c)) { if (micOk()) hear(); else requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, ASK_HEAR); }
        else if ("unhear".equals(c)) { if (sr != null) sr.stopListening(); }
        else if ("caps".equals(c)) caps();
        else if ("bar".equals(c)) bar(m.optBoolean("dark"));
        else if ("ttsSettings".equals(c)) {
            try { startActivity(new Intent("com.android.settings.TTS_SETTINGS")); }
            catch (RuntimeException e) { startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS)); }
        }
    }

    private void send(String ev, Object... kv) {
        try {
            JSONObject o = new JSONObject().put("ev", ev);
            for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]);
            final String js = "window.__native&&__native(" + o + ")";
            runOnUiThread(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript(js, null); } });
        } catch (JSONException e) { throw new IllegalStateException(e); }
    }

    private void caps() { send("caps", "os", "android", "tts", ttsOk, "stt", SpeechRecognizer.isRecognitionAvailable(this)); }

    private void bar(boolean dark) {
        int c = dark ? 0xFF0D1628 : 0xFFEEF4FB;
        root.setBackgroundColor(c);
        getWindow().setStatusBarColor(c);
        // 0x2000: biểu tượng tối trên thanh trạng thái; 0x10: trên thanh điều hướng (Android 8 trở lên)
        boolean o = android.os.Build.VERSION.SDK_INT >= 26;
        if (o) getWindow().setNavigationBarColor(c);
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : 0x2000 | (o ? 0x10 : 0));
    }

    /* ---- Giọng đọc ---- */
    private void startTts() {
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override public void onInit(int st) {
                if (tts == null) return;
                ttsTried = true;
                ttsOk = st == TextToSpeech.SUCCESS && tts.setLanguage(Locale.US) >= TextToSpeech.LANG_AVAILABLE;
                if (ttsOk) { offlineVoice(); tts.setOnUtteranceProgressListener(new Progress()); }
                caps();
            }
        });
    }

    /** Ưu tiên giọng Mỹ đã tải sẵn, chất lượng cao nhất, không cần mạng. */
    private void offlineVoice() {
        try {
            Voice cur = tts.getVoice(), best = null;
            if (cur != null && !cur.isNetworkConnectionRequired() && Locale.US.equals(cur.getLocale())) return;
            Set<Voice> all = tts.getVoices();
            if (all == null) return;
            for (Voice v : all) {
                if (!Locale.US.equals(v.getLocale()) || v.isNetworkConnectionRequired() || v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                if (best == null || v.getQuality() > best.getQuality()) best = v;
            }
            if (best != null) tts.setVoice(best);
        } catch (RuntimeException e) { /* một số bộ đọc không hỗ trợ liệt kê giọng: giữ giọng mặc định */ }
    }

    private class Progress extends UtteranceProgressListener {
        @Override public void onStart(String id) { }
        @Override public void onDone(String id) { send("tts", "id", Integer.parseInt(id)); }
        @Override public void onError(String id) { onDone(id); }
    }

    private void say(JSONObject m) throws JSONException {
        String id = String.valueOf(m.getInt("id"));
        if (!ttsOk) { send("tts", "id", m.getInt("id")); return; }
        tts.setSpeechRate((float) m.optDouble("rate", 1));
        tts.setPitch((float) m.optDouble("pitch", 1));
        if (tts.speak(m.getString("text"), TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) send("tts", "id", m.getInt("id"));
    }

    /* ---- Nghe người học nói ---- */
    private boolean micOk() { return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }

    private void hear() {
        if (sr != null) sr.destroy();
        sr = SpeechRecognizer.createSpeechRecognizer(this);
        sr.setRecognitionListener(new RecognitionListener() {
            private boolean end;
            private ArrayList<String> list(Bundle b) { return b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); }
            @Override public void onResults(Bundle b) {
                if (end) return; end = true;
                ArrayList<String> a = list(b);
                if (a == null || a.isEmpty()) send("err", "code", "no-match"); else send("stt", "alts", new JSONArray(a));
            }
            @Override public void onPartialResults(Bundle b) { ArrayList<String> a = list(b); if (!end && a != null && !a.isEmpty() && a.get(0).length() > 0) send("part", "text", a.get(0)); }
            @Override public void onError(int e) {
                if (end) return; end = true;
                send("err", "code", e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "no-match" : e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "perm" : "e" + e);
            }
            @Override public void onReadyForSpeech(Bundle b) { }
            @Override public void onBeginningOfSpeech() { }
            @Override public void onRmsChanged(float f) { }
            @Override public void onBufferReceived(byte[] b) { }
            @Override public void onEndOfSpeech() { }
            @Override public void onEvent(int i, Bundle b) { }
        });
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US")
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
            .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
            .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        sr.startListening(i);
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        boolean ok = r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED;
        if (code == ASK_HEAR) { if (ok) hear(); else send("err", "code", "perm"); }
        if (code == ASK_WEB && webAsk != null) { if (ok) webAsk.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else webAsk.deny(); webAsk = null; }
    }

    /* ---- Vòng đời ---- */
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.__back?__back():'exit'", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (v == null || v.contains("exit") || "null".equals(v)) finish(); }
        });
    }
    @Override protected void onPause() { super.onPause(); if (tts != null) tts.stop(); if (sr != null) sr.cancel(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); if (ttsTried && !ttsOk && tts != null) { ttsTried = false; tts.shutdown(); startTts(); } }
    @Override protected void onDestroy() {
        if (tts != null) { tts.shutdown(); tts = null; }
        if (sr != null) { sr.destroy(); sr = null; }
        root.removeAllViews(); web.destroy(); web = null;
        super.onDestroy();
    }
}
