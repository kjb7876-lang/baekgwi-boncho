package kr.mongse.hanyakbang;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Writes a save file where the player chooses, through the system's own dialog, so no storage permission is needed. */
@CapacitorPlugin(name = "SaveFile")
public class SaveFilePlugin extends Plugin {

    @PluginMethod
    public void save(PluginCall call) {
        if (call.getString("text") == null) { call.reject("text is missing"); return; }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("text/plain");
        intent.putExtra(Intent.EXTRA_TITLE, call.getString("name", "save.txt"));
        startActivityForResult(call, intent, "chosen");
    }

    @ActivityCallback
    private void chosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = result.getData() == null ? null : result.getData().getData();
        JSObject answer = new JSObject();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            answer.put("saved", false);
            call.resolve(answer);
            return;
        }
        try (OutputStream out = getContext().getContentResolver().openOutputStream(uri)) {
            if (out == null) throw new IOException("no stream");
            out.write(call.getString("text", "").getBytes(StandardCharsets.UTF_8));
        } catch (IOException | SecurityException e) {
            call.reject("could not write the file", e);
            return;
        }
        answer.put("saved", true);
        call.resolve(answer);
    }
}
