package uz.soglom.hayot;

import android.app.job.*;
import android.content.*;

/** Заҳира: будильник ўчиб қолган бўлса, тизим тахминан ҳар 15 дақиқада қайта қўйдиради. Интернет талаб қилмайди. */
public class MedJob extends JobService {
  static final int JOB = 8;
  static void set(Context c, boolean on) {
    JobScheduler j = c.getSystemService(JobScheduler.class);
    if (!on) j.cancel(JOB); else if (j.getPendingJob(JOB) == null) j.schedule(new JobInfo.Builder(JOB, new ComponentName(c, MedJob.class)).setPeriodic(15 * 60_000L).setPersisted(true).build());
  }
  @Override public boolean onStartJob(JobParameters p) { Reminders.all(this); return false; }
  @Override public boolean onStopJob(JobParameters p) { return false; }
}
