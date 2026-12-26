package it.peppe.superpeppe;

import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import androidx.core.content.FileProvider;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/** LAB: all'apertura (e tornando nell'app dopo un'ora) guarda se c'e' una versione nuova, lo dice nel menu' principale, la scarica e apre l'installazione.
 *  La firma e' controllata da Android: si installa sopra solo un'app firmata con la stessa chiave. */
class Aggiorna {
    private static final String BASE = "https://github.com/kenzobengy/SPOS/releases/download/app-lab/";
    private final Gioco a;
    private final Handler h = new Handler(Looper.getMainLooper());
    private volatile boolean finito = false, fermo = false;
    private boolean inCorso = false;
    private long ultimo = 0;
    private File pronto; // scaricato, in attesa del permesso di installare

    Aggiorna(Gioco g) { a = g; }
    void fine() { finito = true; fermo = true; h.removeCallbacksAndMessages(null); }

    void ritorno() {
        if (pronto != null) { if (permesso()) installa(); return; }
        if (inCorso || (ultimo != 0 && SystemClock.elapsedRealtime() - ultimo < 3600000L)) return;
        inCorso = true; ultimo = SystemClock.elapsedRealtime();
        new Thread(() -> {
            try {
                HttpURLConnection c = apri(BASE + "lab.json?t=" + System.currentTimeMillis()); ByteArrayOutputStream o = new ByteArrayOutputStream();
                try (InputStream i = c.getInputStream()) { byte[] b = new byte[4096]; int n; while ((n = i.read(b)) > 0 && o.size() < 65536) o.write(b, 0, n); }
                JSONObject j = new JSONObject(o.toString("UTF-8")); final int v = j.getInt("v"); final String f = j.getString("file"); final long q = j.getLong("size");
                if (!f.matches("[A-Za-z0-9_.]+")) throw new IOException("nome");
                h.post(() -> { if (v > mia()) attendiMenu(v, f, q); else inCorso = false; });
            } catch (Exception e) { h.post(() -> { inCorso = false; ultimo = 0; }); } // senza internet si gioca lo stesso; si riprova alla prossima riapertura
        }).start();
    }
    @SuppressWarnings("deprecation") private int mia() { try { return a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionCode; } catch (Exception e) { return Integer.MAX_VALUE; } }

    private void attendiMenu(final int v, final String f, final long q) {
        if (finito) return;
        a.nelMenu(() -> { if (!finito) avviso(v, f, q); }, () -> h.postDelayed(() -> attendiMenu(v, f, q), 2000));
    }
    private void avviso(final int v, final String f, final long q) {
        new AlertDialog.Builder(a).setTitle("Nuova versione: v" + v).setMessage("Hai la v" + mia() + ". Vuoi scaricare e installare la v" + v + " (" + Math.round(q / 1e6) + " MB)?\nCarriere, tattiche e impostazioni restano.")
            .setPositiveButton("Aggiorna", (d, w) -> scarica(v, f, q)).setNegativeButton("Più tardi", (d, w) -> inCorso = false).setOnCancelListener(d -> inCorso = false).show();
    }

    private void scarica(final int v, final String f, final long q) {
        final ProgressBar p = new ProgressBar(a, null, android.R.attr.progressBarStyleHorizontal); p.setMax(100);
        FrameLayout r = new FrameLayout(a); int m = (int) (24 * a.getResources().getDisplayMetrics().density); r.setPadding(m, m, m, 0); r.addView(p);
        fermo = false;
        final AlertDialog D = new AlertDialog.Builder(a).setTitle("Scarico la v" + v + "…").setView(r).setCancelable(false).setNegativeButton("Annulla", (d, w) -> fermo = true).show();
        new Thread(() -> {
            File dir = new File(a.getCacheDir(), "agg"), t = new File(dir, f);
            try {
                dir.mkdirs(); File[] vecchi = dir.listFiles(); if (vecchi != null) for (File x : vecchi) x.delete();
                HttpURLConnection c = apri(BASE + f); long fatti = 0; int prima = -1;
                try (InputStream i = c.getInputStream(); OutputStream o = new FileOutputStream(t)) {
                    byte[] b = new byte[65536]; int n;
                    while ((n = i.read(b)) > 0) { if (fermo) throw new InterruptedException(); o.write(b, 0, n); fatti += n; final int k = (int) (fatti * 100 / Math.max(1, q)); if (k != prima) { prima = k; h.post(() -> p.setProgress(k)); } }
                }
                if (t.length() != q) throw new IOException("incompleto");
                h.post(() -> { if (finito) return; D.dismiss(); inCorso = false; pronto = t; if (permesso()) installa(); else chiedi(); });
            } catch (InterruptedException e) { t.delete(); h.post(() -> inCorso = false); }
            catch (Exception e) { t.delete(); h.post(() -> { if (finito) return; D.dismiss(); inCorso = false;
                new AlertDialog.Builder(a).setTitle("Scaricamento non riuscito").setMessage("Controlla la connessione e riprova.").setPositiveButton("Riprova", (d, w) -> { inCorso = true; scarica(v, f, q); }).setNegativeButton("Più tardi", null).show(); }); }
        }).start();
    }
    private static HttpURLConnection apri(String u) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode()); return c;
    }

    private boolean permesso() { return Build.VERSION.SDK_INT < 26 || a.getPackageManager().canRequestPackageInstalls(); }
    private void chiedi() { // solo la prima volta
        new AlertDialog.Builder(a).setTitle("Serve un permesso").setMessage("Solo la prima volta: nella schermata che si apre attiva «Consenti da questa origine» per Super Peppe LAB, poi torna indietro.")
            .setPositiveButton("Apri", (d, w) -> { try { a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName()))); } catch (Exception e) { pronto = null; } })
            .setNegativeButton("Più tardi", (d, w) -> pronto = null).setOnCancelListener(d -> pronto = null).show();
    }
    private void installa() {
        File f = pronto; pronto = null; if (f == null || !f.exists()) return;
        Uri u = FileProvider.getUriForFile(a, a.getPackageName() + ".file", f);
        a.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK));
    }
}
