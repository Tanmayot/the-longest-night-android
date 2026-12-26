package com.longestnight.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {

    private static final String TAG = "TheLongestNight";
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private FrameLayout rootLayout;
    private WebView webView;
    private long lastBackAt = 0L;
    private boolean safeReloadAttempted = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#05070c"));
        setContentView(rootLayout);

        try {
            Window window = getWindow();
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                WindowManager.LayoutParams lp = window.getAttributes();
                lp.layoutInDisplayCutoutMode =
                        WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                window.setAttributes(lp);
            }
        } catch (Throwable t) {
            Log.w(TAG, "Window setup warning", t);
        }

        rootLayout.post(this::hideSystemBars);

        try {
            initWebView("https://" + ASSET_HOST + "/www/index.html");
        } catch (Throwable t) {
            Log.e(TAG, "Failed to initialize WebView", t);
            showErrorScreen("Unable to start the game WebView on this device.", t);
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void initWebView(String startUrl) {
        if (webView != null) {
            rootLayout.removeView(webView);
            try {
                webView.destroy();
            } catch (Throwable ignored) {
            }
            webView = null;
        }

        WebView wv = new WebView(this);
        wv.setBackgroundColor(Color.parseColor("#05070c"));
        wv.setOverScrollMode(View.OVER_SCROLL_NEVER);
        wv.setHorizontalScrollBarEnabled(false);
        wv.setVerticalScrollBarEnabled(false);
        // Do NOT force View.LAYER_TYPE_HARDWARE on WebView: it creates an extra offscreen FBO
        // layer that can crash Chromium's GPU compositor on low-RAM Android devices running WebGL2.
        WebView.setWebContentsDebuggingEnabled(true);

        WebSettings settings = wv.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(false);
        }

        wv.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage consoleMessage) {
                if (consoleMessage != null && consoleMessage.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    Log.e(TAG, consoleMessage.sourceId() + ":" + consoleMessage.lineNumber()
                            + " " + consoleMessage.message());
                }
                return super.onConsoleMessage(consoleMessage);
            }
        });

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null || !ASSET_HOST.equalsIgnoreCase(uri.getHost())) {
                    return null;
                }
                String path = uri.getPath();
                if (path == null || !path.startsWith("/www/")) {
                    return emptyResponse(404, "Not Found");
                }
                String rel = path.substring("/www/".length());
                if (rel.isEmpty() || rel.endsWith("/")) {
                    rel += "index.html";
                }
                if (rel.contains("..")) {
                    return emptyResponse(403, "Forbidden");
                }
                String assetPath = "www/" + rel;
                try {
                    InputStream stream = getAssets().open(assetPath);
                    Map<String, String> headers = new HashMap<>();
                    headers.put("Access-Control-Allow-Origin", "*");
                    headers.put("Cache-Control", "no-store");
                    String mime = mimeOf(assetPath);
                    String encoding = isTextMime(mime) ? "utf-8" : null;
                    return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
                } catch (IOException e) {
                    return emptyResponse(404, "Not Found");
                }
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                Log.e(TAG, "WebView render process gone (didCrash="
                        + (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && detail != null && detail.didCrash()) + ")");
                if (!safeReloadAttempted) {
                    safeReloadAttempted = true;
                    runOnUiThread(() -> {
                        try {
                            Toast.makeText(MainActivity.this,
                                    "Graphics reset detected — switching to Ultra Low safe mode...",
                                    Toast.LENGTH_SHORT).show();
                            initWebView("https://" + ASSET_HOST + "/www/index.html?q=ultralow&noworker=1");
                        } catch (Throwable t) {
                            showErrorScreen("WebView graphics renderer crashed.", t);
                        }
                    });
                    return true;
                }
                runOnUiThread(() -> showErrorScreen(
                        "Android System WebView graphics renderer stopped (possible low GPU memory / WebGL2 driver limit).",
                        null));
                return true;
            }
        });

        wv.addJavascriptInterface(new AndroidBridge(this), "AndroidBridge");
        rootLayout.addView(wv, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
        webView = wv;
        wv.loadUrl(startUrl);
    }

    private void showErrorScreen(String summary, Throwable t) {
        if (rootLayout == null) return;
        rootLayout.removeAllViews();
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#0b0d14"));
        TextView tv = new TextView(this);
        tv.setTextColor(Color.parseColor("#f2d6b3"));
        tv.setTextSize(14f);
        int pad = 40;
        tv.setPadding(pad, pad, pad, pad);
        StringBuilder sb = new StringBuilder();
        sb.append("The Longest Night - Startup Diagnostics\n\n");
        sb.append(summary).append("\n\n");
        sb.append("Android SDK: ").append(Build.VERSION.SDK_INT)
          .append(" (").append(Build.MODEL).append(")\n\n");
        if (t != null) {
            StringWriter sw = new StringWriter();
            t.printStackTrace(new PrintWriter(sw));
            sb.append(sw.toString());
        }
        tv.setText(sb.toString());
        scroll.addView(tv);
        rootLayout.addView(scroll, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(function(){"
                        + "var g=window.GAME&&window.GAME.G;"
                        + "if(!g)return 'title';"
                        + "if(g.state==='fight'&&!g.paused){g.setPaused(true);return 'handled';}"
                        + "if(g.paused||g.state==='title'){"
                        + "var wasOpen=!!(g.pause&&g.pause.isOpen);"
                        + "window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}));"
                        + "return (g.state==='title'&&!wasOpen)?'title':'handled';"
                        + "}"
                        + "return 'handled';"
                        + "})();",
                result -> {
                    if ("\"title\"".equals(result)) {
                        long now = System.currentTimeMillis();
                        if (now - lastBackAt < 2000L) {
                            finish();
                        } else {
                            lastBackAt = now;
                            Toast.makeText(this, "Press Back again to exit", Toast.LENGTH_SHORT).show();
                        }
                    }
                }
        );
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) {
            try {
                webView.evaluateJavascript(
                        "try{window.GAME&&window.GAME.G&&window.GAME.G.setPaused&&window.GAME.G.setPaused(true)}catch(e){}",
                        null
                );
                webView.onPause();
                webView.pauseTimers();
            } catch (Throwable ignored) {
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            try {
                webView.resumeTimers();
                webView.onResume();
            } catch (Throwable ignored) {
            }
        }
        if (rootLayout != null) {
            rootLayout.post(this::hideSystemBars);
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            try {
                webView.destroy();
            } catch (Throwable ignored) {
            }
            webView = null;
        }
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                getWindow().setDecorFitsSystemWindows(false);
                WindowInsetsController ctrl = getWindow().getInsetsController();
                if (ctrl != null) {
                    ctrl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                    ctrl.hide(WindowInsets.Type.systemBars());
                }
            } else {
                View decor = getWindow().getDecorView();
                if (decor != null) {
                    decor.setSystemUiVisibility(
                            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    );
                }
            }
        } catch (Throwable t) {
            Log.w(TAG, "hideSystemBars warning", t);
        }
    }

    private static WebResourceResponse emptyResponse(int statusCode, String reason) {
        return new WebResourceResponse(
                "text/plain",
                "utf-8",
                statusCode,
                reason,
                new HashMap<>(),
                new ByteArrayInputStream(new byte[0])
        );
    }

    private static boolean isTextMime(String mime) {
        return mime.startsWith("text/")
                || "application/javascript".equals(mime)
                || "application/json".equals(mime)
                || "image/svg+xml".equals(mime);
    }

    private static String mimeOf(String path) {
        int dot = path.lastIndexOf('.');
        String ext = dot >= 0 ? path.substring(dot + 1).toLowerCase(Locale.ROOT) : "";
        switch (ext) {
            case "html": return "text/html";
            case "js":
            case "mjs": return "application/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webp": return "image/webp";
            case "jpg":
            case "jpeg": return "image/jpeg";
            case "png": return "image/png";
            case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2";
            case "woff": return "font/woff";
            case "ttf": return "font/ttf";
            case "mp3": return "audio/mpeg";
            case "bin": return "application/octet-stream";
            default: return "application/octet-stream";
        }
    }

    private static class AndroidBridge {
        private Vibrator vibrator;

        @SuppressWarnings("deprecation")
        AndroidBridge(Context context) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    VibratorManager mgr = (VibratorManager) context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                    this.vibrator = mgr != null ? mgr.getDefaultVibrator() : null;
                } else {
                    this.vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
                }
            } catch (Throwable ignored) {
                this.vibrator = null;
            }
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void vibrate(int ms, int amplitude) {
            if (vibrator == null) return;
            try {
                if (!vibrator.hasVibrator()) return;
                long dur = Math.max(10L, Math.min(250L, ms));
                int amp = Math.max(1, Math.min(255, amplitude));
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createOneShot(dur, amp));
                } else {
                    vibrator.vibrate(dur);
                }
            } catch (Throwable ignored) {
            }
        }
    }
}
