package com.fieldandfollow.app;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private static final int SAFE_AREA_TYPES =
        WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BackupFilesPlugin.class);
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) {
                ViewCompat.requestApplyInsets(getWindow().getDecorView());
            }
        });
        super.onCreate(savedInstanceState);
        if (getBridge() == null) {
            return;
        }

        WindowCompat.enableEdgeToEdge(getWindow());
        var decor = getWindow().getDecorView();
        WindowCompat.getInsetsController(getWindow(), decor).setAppearanceLightStatusBars(true);
        ViewCompat.setOnApplyWindowInsetsListener(decor, (view, windowInsets) -> {
            Insets safeArea = windowInsets.getInsets(SAFE_AREA_TYPES);
            int keyboardHeight = windowInsets.getInsets(WindowInsetsCompat.Type.ime()).bottom;
            view.setPadding(0, 0, 0, keyboardHeight);

            // Supply the same safe area to old and new WebViews without insetting the canvas.
            updateSafeArea(safeArea, keyboardHeight);
            return new WindowInsetsCompat.Builder(windowInsets)
                .setInsets(SAFE_AREA_TYPES, Insets.NONE)
                .setDisplayCutout(null)
                .build();
        });
        ViewCompat.requestApplyInsets(decor);
    }

    private void updateSafeArea(Insets safeArea, int keyboardHeight) {
        float density = getResources().getDisplayMetrics().density;
        String script = String.format(Locale.US, """
            (() => {
                const style = document.documentElement?.style;
                if (!style) return;
                style.setProperty('--app-safe-top', '%dpx');
                style.setProperty('--app-safe-right', '%dpx');
                style.setProperty('--app-safe-bottom', '%dpx');
                style.setProperty('--app-safe-left', '%dpx');
            })()
            """,
            (int) Math.ceil(safeArea.top / density),
            (int) Math.ceil(safeArea.right / density),
            (int) Math.ceil(Math.max(0, safeArea.bottom - keyboardHeight) / density),
            (int) Math.ceil(safeArea.left / density)
        );
        getBridge().getWebView().evaluateJavascript(script, null);
    }
}
