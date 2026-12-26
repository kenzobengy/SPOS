package it.peppe.superpeppe;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/** Il gioco sta in una pagina dentro l'app: indirizzo interno fisso, cosi' i salvataggi restano a ogni aggiornamento. */
public class Gioco extends Activity {
    private static final String INIZIO = "https://appassets.androidplatform.net/index.html";
    private static final int SCEGLI = 7;
    private WebView web;
    private ValueCallback<Uri[]> scelta;
    private Aggiorna agg;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT < 29 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 1);
        apri();
        if (getResources().getBoolean(R.bool.si_aggiorna)) agg = new Aggiorna(this);
    }

    /** Risponde se nel gioco si vede il menu' principale (gli avvisi non devono mai comparire durante una partita). */
    void nelMenu(final Runnable si, final Runnable no) {
        if (web == null) { no.run(); return; }
        web.evaluateJavascript("!!document.querySelector('#menu.show')", r -> ("true".equals(r) ? si : no).run());
    }

    private void apri() {
        web = new WebView(this);
        web.setBackgroundColor(0xFF10260E);
        web.setFocusable(true); web.setFocusableInTouchMode(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(true); s.setTextZoom(100); s.setSupportZoom(false);
        s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true);
        final WebViewAssetLoader L = new WebViewAssetLoader.Builder().addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return L.shouldInterceptRequest(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl(); if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* nessun browser */ } return true;
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { // memoria finita: si riparte dall'inizio
                v.destroy(); web = null; apri(); return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (scelta != null) scelta.onReceiveValue(null); scelta = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(i, SCEGLI); } catch (Exception e) { scelta = null; return false; } return true;
            }
        });
        web.addJavascriptInterface(new Ponte(), "SposAndroid");
        setContentView(web); web.requestFocus(); web.loadUrl(INIZIO); schermo();
    }

    @Override protected void onActivityResult(int q, int r, Intent d) {
        super.onActivityResult(q, r, d);
        if (q != SCEGLI || scelta == null) return;
        scelta.onReceiveValue(r == RESULT_OK && d != null && d.getData() != null ? new Uri[]{d.getData()} : null); scelta = null;
    }

    @SuppressWarnings("deprecation") private void schermo() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) schermo(); }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); schermo(); if (agg != null) agg.ritorno(); }
    @Override protected void onDestroy() { if (agg != null) agg.fine(); if (web != null) web.destroy(); super.onDestroy(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { // il tasto Indietro fa come Esc nel gioco
        if (web != null) web.evaluateJavascript("window.__indietro && window.__indietro()", null);
    }

    /** Salvataggio dei file (registri, video, campionati, carriere) nella cartella Download. */
    private class Ponte {
        private final Map<Integer, Object[]> aperti = new HashMap<>();
        private int n = 0;
        @JavascriptInterface public void close() { runOnUiThread(Gioco.this::finishAndRemoveTask); }
        @JavascriptInterface public synchronized int saveBegin(String nome, String tipo) {
            nome = nome.replaceAll("[\\\\/:*?\"<>|]", "_");
            try {
                OutputStream o; Object dove;
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, nome); v.put(MediaStore.Downloads.MIME_TYPE, tipo);
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/SuperPeppe"); v.put(MediaStore.Downloads.IS_PENDING, 1);
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v); if (u == null) throw new Exception("Download non disponibile");
                    o = getContentResolver().openOutputStream(u); dove = u;
                } else {
                    File d = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "SuperPeppe"); d.mkdirs();
                    File f = new File(d, nome); o = new FileOutputStream(f); dove = f;
                }
                aperti.put(++n, new Object[]{o, dove, nome}); return n;
            } catch (Exception e) { avviso("File non salvato: " + e.getMessage()); return 0; }
        }
        @JavascriptInterface public synchronized boolean saveChunk(int id, String dati) {
            Object[] a = aperti.get(id); if (a == null) return false;
            try { ((OutputStream) a[0]).write(Base64.decode(dati, Base64.NO_WRAP)); return true; }
            catch (Exception e) { avviso("File non salvato: " + e.getMessage()); return false; }
        }
        @JavascriptInterface public synchronized void saveEnd(int id) {
            Object[] a = aperti.remove(id); if (a == null) return;
            try {
                ((OutputStream) a[0]).close();
                if (a[1] instanceof Uri) { ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.IS_PENDING, 0); getContentResolver().update((Uri) a[1], v, null, null); }
                avviso("Salvato in Download/SuperPeppe: " + a[2]);
            } catch (Exception e) { avviso("File non salvato: " + e.getMessage()); }
        }
        private void avviso(final String t) { runOnUiThread(() -> Toast.makeText(Gioco.this, t, Toast.LENGTH_LONG).show()); }
    }
}
