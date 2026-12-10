package ke.ac.eastportinternationalcollege.erp;

import android.annotation.SuppressLint;
import android.app.DownloadManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends AppCompatActivity {

    private static final String PORTAL_URL = BuildConfig.PORTAL_URL;

    private WebView webView;
    private SwipeRefreshLayout swipeRefresh;
    private ProgressBar topProgressBar;
    private LinearLayout splashOverlay;
    private LinearLayout offlineOverlay;

    private ValueCallback<Uri[]> filePathCallback;
    private boolean hasLoadedInitialPage = false;
    private boolean pageLoadFailed = false;
    private long lastBackPressMs = 0L;

    private final ActivityResultLauncher<Intent> fileChooserLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (filePathCallback == null) return;
                Uri[] results = null;
                if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                    Intent data = result.getData();
                    if (data.getClipData() != null) {
                        int count = data.getClipData().getItemCount();
                        results = new Uri[count];
                        for (int i = 0; i < count; i++) {
                            results[i] = data.getClipData().getItemAt(i).getUri();
                        }
                    } else if (data.getData() != null) {
                        results = new Uri[]{data.getData()};
                    }
                }
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            });

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        webView = findViewById(R.id.webView);
        swipeRefresh = findViewById(R.id.swipeRefresh);
        topProgressBar = findViewById(R.id.topProgressBar);
        splashOverlay = findViewById(R.id.splashOverlay);
        offlineOverlay = findViewById(R.id.offlineOverlay);
        Button retryButton = findViewById(R.id.retryButton);

        configureWebView();
        configureSwipeRefresh();
        configureBackNavigation();

        retryButton.setOnClickListener(v -> {
            if (isNetworkAvailable()) {
                offlineOverlay.setVisibility(View.GONE);
                splashOverlay.setVisibility(View.VISIBLE);
                pageLoadFailed = false;
                String target = (webView.getUrl() != null && webView.getUrl().startsWith("https://"))
                        ? webView.getUrl()
                        : PORTAL_URL;
                webView.loadUrl(target);
            } else {
                Toast.makeText(this, "Still offline. Please enable Wi-Fi or mobile data.", Toast.LENGTH_SHORT).show();
            }
        });

        String launchUrl = resolveLaunchUrl(getIntent());
        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
            splashOverlay.setVisibility(View.GONE);
            hasLoadedInitialPage = true;
        } else if (isNetworkAvailable()) {
            webView.loadUrl(launchUrl);
        } else {
            splashOverlay.setVisibility(View.GONE);
            offlineOverlay.setVisibility(View.VISIBLE);
        }
    }

    private String resolveLaunchUrl(Intent intent) {
        if (intent != null && Intent.ACTION_VIEW.equals(intent.getAction()) && intent.getData() != null) {
            String url = intent.getData().toString();
            if (url.startsWith("https://eastportinternationalcollege.ac.ke")) {
                if (url.contains("#/portal") || url.contains("/portal") || url.contains("/apply")) {
                    return url;
                }
                return PORTAL_URL;
            }
        }
        return PORTAL_URL;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String url = resolveLaunchUrl(intent);
        if (!PORTAL_URL.equals(url)) {
            webView.loadUrl(url);
        }
    }

    @SuppressLint({"SetJavaScriptEnabled"})
    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUserAgentString(settings.getUserAgentString() + " EastportMobileApp/" + BuildConfig.VERSION_NAME);

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new EastportAndroidBridge(), "EastportAndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null) return false;
                String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
                String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";

                // Handle phone calls, emails, SMS, WhatsApp natively
                if ("tel".equals(scheme) || "mailto".equals(scheme) || "sms".equals(scheme) || "whatsapp".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "No app installed to handle this action.", Toast.LENGTH_SHORT).show();
                    }
                    return true;
                }

                // Keep Eastport College portal URLs inside the app
                if (("https".equals(scheme) || "http".equals(scheme)) &&
                        (host.endsWith("eastportinternationalcollege.ac.ke") || host.endsWith("eastportcollege.ac.ke"))) {
                    return false;
                }

                // Open external links (WhatsApp web, KNEC, TVETA, etc.) in external browser/app
                if ("https".equals(scheme) || "http".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                    }
                    return true;
                }

                return false;
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                pageLoadFailed = false;
                if (hasLoadedInitialPage) {
                    topProgressBar.setVisibility(View.VISIBLE);
                    topProgressBar.setProgress(15);
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                swipeRefresh.setRefreshing(false);
                topProgressBar.setVisibility(View.GONE);
                if (!pageLoadFailed) {
                    offlineOverlay.setVisibility(View.GONE);
                    if (!hasLoadedInitialPage) {
                        hasLoadedInitialPage = true;
                        splashOverlay.animate().alpha(0f).setDuration(260).withEndAction(() -> {
                            splashOverlay.setVisibility(View.GONE);
                            splashOverlay.setAlpha(1f);
                        }).start();
                    }
                    injectNativeDownloadAndPrintBridge(view);
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request != null && request.isForMainFrame()) {
                    pageLoadFailed = true;
                    swipeRefresh.setRefreshing(false);
                    topProgressBar.setVisibility(View.GONE);
                    splashOverlay.setVisibility(View.GONE);
                    offlineOverlay.setVisibility(View.VISIBLE);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                super.onProgressChanged(view, newProgress);
                if (hasLoadedInitialPage) {
                    topProgressBar.setProgress(newProgress);
                    topProgressBar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
                }
            }

            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = params.createIntent();
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    fileChooserLauncher.launch(intent);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "Unable to open file picker.", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            if (url == null) return;
            if (url.startsWith("blob:")) {
                String safeFilename = URLUtil.guessFileName(url, contentDisposition, mimeType);
                String js = "(function(){"
                        + "fetch('" + url.replace("'", "\\'") + "')"
                        + ".then(r=>r.blob())"
                        + ".then(b=>{var fr=new FileReader();fr.onloadend=function(){"
                        + "window.EastportAndroidBridge.saveBase64File(fr.result,'" + safeFilename.replace("'", "") + "','" + (mimeType != null ? mimeType : "application/octet-stream") + "');"
                        + "};fr.readAsDataURL(b);});})();";
                webView.evaluateJavascript(js, null);
                return;
            }

            try {
                DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                String fileName = URLUtil.guessFileName(url, contentDisposition, mimeType);
                req.setMimeType(mimeType);
                String cookies = CookieManager.getInstance().getCookie(url);
                if (cookies != null) req.addRequestHeader("Cookie", cookies);
                req.addRequestHeader("User-Agent", userAgent);
                req.setTitle(fileName);
                req.setDescription("Downloading from Eastport College ERP");
                req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);
                DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                if (dm != null) {
                    dm.enqueue(req);
                    Toast.makeText(this, "Downloading " + fileName + "…", Toast.LENGTH_SHORT).show();
                }
            } catch (Exception e) {
                Toast.makeText(this, "Download failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
            }
        });
    }

    private void injectNativeDownloadAndPrintBridge(WebView view) {
        String bridgeScript = "(function(){"
                + "if(window.__eastportNativeBridgeReady)return;"
                + "window.__eastportNativeBridgeReady=true;"
                + "function enforcePortalMode(){"
                + "  var p=(window.location.pathname||'/').toLowerCase();"
                + "  var h=(window.location.hash||'').toLowerCase();"
                + "  if(h.indexOf('#/website')===0||h.indexOf('#/home')===0||h==='#/'||h==='#'||p==='/'||p.indexOf('/website')===0||p.indexOf('/home')===0){"
                + "    if(window.history&&window.history.replaceState){window.history.replaceState({},'','/portal');}"
                + "    window.dispatchEvent(new PopStateEvent('popstate'));"
                + "  }"
                + "  var btns=document.querySelectorAll('button,a');"
                + "  for(var i=0;i<btns.length;i++){"
                + "    var txt=(btns[i].textContent||'').trim().toLowerCase();"
                + "    var title=(btns[i].getAttribute('title')||'').toLowerCase();"
                + "    if(txt==='visit college website'||txt==='college website'||txt.indexOf('back to college website')!==-1||txt.indexOf('return to college website')!==-1||title.indexOf('visit public college website')!==-1){"
                + "      btns[i].style.display='none';"
                + "      if(btns[i].parentElement&&btns[i].parentElement.children.length===1&&btns[i].parentElement.tagName==='DIV'){"
                + "        btns[i].parentElement.style.display='none';"
                + "      }"
                + "    }"
                + "  }"
                + "}"
                + "enforcePortalMode();"
                + "window.addEventListener('popstate',enforcePortalMode);"
                + "window.addEventListener('hashchange',enforcePortalMode);"
                + "if(window.MutationObserver&&document.body){"
                + "  new MutationObserver(enforcePortalMode).observe(document.body,{childList:true,subtree:true});"
                + "}"
                + "window.print=function(){if(window.EastportAndroidBridge){window.EastportAndroidBridge.printCurrentPage();}};"
                + "document.addEventListener('click',function(e){"
                + "  var a=e.target&&e.target.closest?e.target.closest('a[download]'):null;"
                + "  if(a&&a.href&&a.href.indexOf('blob:')===0){"
                + "    e.preventDefault();"
                + "    var fname=a.getAttribute('download')||'eastport_document.pdf';"
                + "    fetch(a.href).then(function(r){return r.blob();}).then(function(b){"
                + "      var fr=new FileReader();"
                + "      fr.onloadend=function(){window.EastportAndroidBridge.saveBase64File(fr.result,fname,b.type||'application/octet-stream');};"
                + "      fr.readAsDataURL(b);"
                + "    });"
                + "  }"
                + "},true);"
                + "})();";
        view.evaluateJavascript(bridgeScript, null);
    }

    private void configureSwipeRefresh() {
        swipeRefresh.setColorSchemeResources(R.color.eastport_navy, R.color.eastport_gold);
        swipeRefresh.setOnChildScrollUpCallback((parent, child) -> webView.getScrollY() > 0);
        swipeRefresh.setOnRefreshListener(() -> {
            if (isNetworkAvailable()) {
                webView.reload();
            } else {
                swipeRefresh.setRefreshing(false);
                offlineOverlay.setVisibility(View.VISIBLE);
            }
        });
    }

    private void configureBackNavigation() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack();
                } else {
                    long now = System.currentTimeMillis();
                    if (now - lastBackPressMs < 2000L) {
                        finish();
                    } else {
                        lastBackPressMs = now;
                        Toast.makeText(MainActivity.this, R.string.press_back_exit, Toast.LENGTH_SHORT).show();
                    }
                }
            }
        });
    }

    private boolean isNetworkAvailable() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return false;
        Network activeNetwork = cm.getActiveNetwork();
        if (activeNetwork == null) return false;
        NetworkCapabilities caps = cm.getNetworkCapabilities(activeNetwork);
        return caps != null && (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                || caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
                || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET));
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
    }

    @Override
    protected void onPause() {
        super.onPause();
        webView.onPause();
        CookieManager.getInstance().flush();
    }

    private class EastportAndroidBridge {
        @JavascriptInterface
        public void printCurrentPage() {
            runOnUiThread(() -> {
                try {
                    PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    if (printManager != null) {
                        String jobName = "Eastport_College_Document_" + System.currentTimeMillis();
                        PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(jobName);
                        printManager.print(jobName, adapter, new PrintAttributes.Builder().build());
                    }
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Print failed: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void saveBase64File(String dataUrl, String filename, String mimeType) {
            runOnUiThread(() -> {
                try {
                    if (dataUrl == null || !dataUrl.contains(",")) return;
                    String base64 = dataUrl.substring(dataUrl.indexOf(",") + 1);
                    byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                    String cleanName = (filename == null || filename.trim().isEmpty())
                            ? "eastport_export_" + System.currentTimeMillis() + ".pdf"
                            : filename.replaceAll("[^a-zA-Z0-9._-]", "_");
                    String resolvedMime = (mimeType == null || mimeType.trim().isEmpty())
                            ? "application/octet-stream"
                            : mimeType;

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        ContentValues values = new ContentValues();
                        values.put(MediaStore.Downloads.DISPLAY_NAME, cleanName);
                        values.put(MediaStore.Downloads.MIME_TYPE, resolvedMime);
                        values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/EastportCollege");
                        ContentResolver resolver = getContentResolver();
                        Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                        if (uri != null) {
                            try (OutputStream out = resolver.openOutputStream(uri)) {
                                if (out != null) out.write(bytes);
                            }
                        }
                    } else {
                        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "EastportCollege");
                        if (!dir.exists()) dir.mkdirs();
                        File file = new File(dir, cleanName);
                        try (FileOutputStream fos = new FileOutputStream(file)) {
                            fos.write(bytes);
                        }
                    }
                    Toast.makeText(MainActivity.this, "Saved to Downloads/EastportCollege/" + cleanName, Toast.LENGTH_LONG).show();
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Could not save file: " + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            });
        }
    }
}
