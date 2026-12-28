package uz.soglom.hayot

import android.app.Activity
import android.os.Bundle
import android.widget.ScrollView
import android.widget.TextView

/* Health Connect'даги «махфийлик сиёсати» ҳаволаси шу ерни очади */
class RationaleActivity : Activity() {
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        setTitle(R.string.hc_title)
        val p = (20 * resources.displayMetrics.density).toInt()
        setContentView(ScrollView(this).apply {
            fitsSystemWindows = true
            addView(TextView(context).apply { setText(R.string.hc_why); textSize = 17f; setPadding(p, p, p, p) })
        })
    }
}
