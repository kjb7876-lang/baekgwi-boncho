package kr.mongse.hanyakbang;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(SaveFilePlugin.class);
        super.onCreate(savedInstanceState);
        // The game closes its own sheets on back; at the top level it asks for a second press
        // (and saves) before the app closes, so one stray press never drops the player out.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView view = getBridge() == null ? null : getBridge().getWebView();
                if (view == null) { finish(); return; }
                if (view.canGoBack()) { view.goBack(); return; }
                view.evaluateJavascript(
                    "(function(){try{return typeof window.HanyakBack==='function'?!!window.HanyakBack():false}catch(e){return false}})()",
                    value -> { if (!"true".equals(value)) finish(); });
            }
        });
    }
}
