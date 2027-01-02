package uz.soglom.hayot;

import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.os.*;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.BooleanSupplier;

/** Соатдан стандарт Heart Rate хизмати (0x180D) ёки FitPro канали орқали пульс. Ҳолат ва сақлаш JavaScript'да (maket/src/ble.js). Ҳамма иш асосий оқимда. */
@SuppressWarnings({"deprecation", "MissingPermission"})
final class Heart {
  interface Out { void ev(int n, String e, String a, String b, boolean c); }
  static final UUID SVC = u("180d"), CH = u("2a37"), CFG = u("2902");
  static UUID u(String s) { return UUID.fromString("0000" + s + "-0000-1000-8000-00805f9b34fb"); }
  private final Context c; private final Out out; private final Handler h = new Handler(Looper.getMainLooper());
  private BluetoothGatt gatt; private ScanCallback scan;
  Heart(Context c, Out out) { this.c = c; this.out = out; }

  BluetoothAdapter adapter() { BluetoothManager m = c.getSystemService(BluetoothManager.class); return m == null ? null : m.getAdapter(); }
  boolean on() { BluetoothAdapter a = adapter(); return a != null && a.isEnabled(); }

  void scan(int n) {
    h.post(() -> {
      stopScan();
      try {
        // ўз иловасига уланган соат эфирда кўринмаслиги мумкин, шунинг учун уланганлари алоҳида
        for (BluetoothDevice d : c.getSystemService(BluetoothManager.class).getConnectedDevices(BluetoothProfile.GATT)) if (d.getName() != null) out.ev(n, "dev", d.getAddress(), d.getName(), true);
        BluetoothLeScanner s = adapter().getBluetoothLeScanner();
        if (s == null) { out.ev(n, "end", "", "", false); return; }
        Set<String> seen = new HashSet<>();
        scan = new ScanCallback() {
          @Override public void onScanResult(int t, ScanResult r) {
            if (scan != this) return;
            ScanRecord q = r.getScanRecord(); String m = q != null && q.getDeviceName() != null ? q.getDeviceName() : r.getDevice().getName();
            boolean hr = q != null && q.getServiceUuids() != null && q.getServiceUuids().contains(new ParcelUuid(SVC));
            if ((m != null && !m.trim().isEmpty() || hr) && seen.add(r.getDevice().getAddress())) out.ev(n, "dev", r.getDevice().getAddress(), m == null ? "" : m.trim(), false);
          }
          @Override public void onScanFailed(int code) { if (scan == this) { scan = null; out.ev(n, "end", "", "", false); } }
        };
        s.startScan(null, new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), scan);
      } catch (RuntimeException e) { scan = null; out.ev(n, "end", "", "", false); }
    });
  }
  private void stopScan() { ScanCallback s = scan; scan = null; if (s != null) try { adapter().getBluetoothLeScanner().stopScan(s); } catch (RuntimeException e) { /* Bluetooth ўчган */ } }
  private void drop() { BluetoothGatt g = gatt; gatt = null; if (g != null) try { g.disconnect(); g.close(); } catch (RuntimeException e) { /* Bluetooth ўчган */ } }
  void close() { h.post(() -> { stopScan(); drop(); }); }

  void open(int n, String id) {
    h.post(() -> {
      stopScan(); drop();
      try { gatt = adapter().getRemoteDevice(id).connectGatt(c, false, new Cb(n), BluetoothDevice.TRANSPORT_LE, BluetoothDevice.PHY_LE_1M_MASK, h); } catch (RuntimeException e) { gatt = null; }
      if (gatt == null) out.ev(n, "end", "", "", false);
    });
  }

  private final class Cb extends BluetoothGattCallback {
    final int n; Cb(int n) { this.n = n; }
    void end() { drop(); out.ev(n, "end", "", "", false); }
    @Override public void onConnectionStateChange(BluetoothGatt g, int st, int s) {
      if (g != gatt) return;
      if (st == BluetoothGatt.GATT_SUCCESS && s == BluetoothProfile.STATE_CONNECTED) { if (!g.discoverServices()) end(); } else if (st != BluetoothGatt.GATT_SUCCESS || s == BluetoothProfile.STATE_DISCONNECTED) end();
    }
    @Override public void onServicesDiscovered(BluetoothGatt g, int st) {
      if (g != gatt) return;
      if (st != BluetoothGatt.GATT_SUCCESS) { end(); return; }
      BluetoothGattService s = g.getService(SVC); BluetoothGattCharacteristic x = s == null ? null : s.getCharacteristic(CH);
      // Only service metadata. Never include identifiers, readings or characteristic values.
      StringBuilder report = new StringBuilder("BLE GATT");
      for (BluetoothGattService service : g.getServices()) {
        report.append("\n").append(service.getUuid());
        for (BluetoothGattCharacteristic ch : service.getCharacteristics()) {
          int flags = ch.getProperties();
          report.append("\n  ").append(ch.getUuid());
          if ((flags & 2) != 0) report.append(" R");
          if ((flags & 4) != 0) report.append(" WNR");
          if ((flags & 8) != 0) report.append(" W");
          if ((flags & 16) != 0) report.append(" N");
          if ((flags & 32) != 0) report.append(" I");
        }
      }
      BluetoothGattService f = g.getService(UUID.fromString(FitPro.SVC)); BluetoothGattCharacteristic rx = f == null ? null : f.getCharacteristic(UUID.fromString(FitPro.RX)); tx = f == null ? null : f.getCharacteristic(UUID.fromString(FitPro.TX));
      boolean fit = rx != null && tx != null;
      if (x == null && !fit) { drop(); out.ev(n, "no", report.toString(), "", false); return; }
      out.ev(n, "profile", base = report.toString(), "", false);
      if (x != null) ops.add(() -> listen(g, x));
      if (fit) { // билагузукда экран йўқ: ўлчашни илова ўзи бошлайди
        ops.add(() -> listen(g, rx));
        ops.add(() -> send(g, FitPro.hello())); ops.add(() -> send(g, FitPro.time(LocalDateTime.now())));
        h.postDelayed(() -> measure(g), 1500);
      }
      next();
      if (g == gatt) out.ev(n, "wait", fit ? "fit" : "", "", false);
    }
    /* Android бир вақтда битта GATT амалини бажаради: кейингиси олдингисининг жавобидан кейин кетади */
    private final ArrayDeque<BooleanSupplier> ops = new ArrayDeque<>(); private boolean busy; private BluetoothGattCharacteristic tx;
    private void next() { if (busy) return; BooleanSupplier o = ops.poll(); if (o == null) return; busy = true; if (!o.getAsBoolean()) end(); }
    private boolean listen(BluetoothGatt g, BluetoothGattCharacteristic x) {
      if (!g.setCharacteristicNotification(x, true)) return false;
      BluetoothGattDescriptor d = x.getDescriptor(CFG);
      if (d == null) { busy = false; next(); return true; }
      d.setValue((x.getProperties() & BluetoothGattCharacteristic.PROPERTY_NOTIFY) != 0 ? BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE : BluetoothGattDescriptor.ENABLE_INDICATION_VALUE);
      return g.writeDescriptor(d);
    }
    private boolean send(BluetoothGatt g, byte[] v) {
      tx.setWriteType((tx.getProperties() & BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE) != 0 ? BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE : BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
      return tx.setValue(v) && g.writeCharacteristic(tx);
    }
    private void measure(BluetoothGatt g) { if (g != gatt) return; ops.add(() -> send(g, FitPro.measure())); next(); h.postDelayed(() -> measure(g), 45000); }
    private final Set<String> kinds = new LinkedHashSet<>(); private String base = "";
    private void fit(BluetoothGatt g, byte[] b) {
      int v = FitPro.hr(b, LocalDateTime.now());
      if (kinds.size() < 20 && kinds.add(FitPro.kind(b) + (FitPro.isHr(b) && v < 0 ? " -" : ""))) out.ev(n, "profile", base + "\nFitPro: " + String.join(", ", kinds), "", false);
      if (FitPro.isHr(b)) { ops.add(() -> send(g, FitPro.ack(b))); next(); }
      if (v > 0) out.ev(n, "hr", String.valueOf(v), "", false);
    }
    @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int st) { if (g != gatt) return; if (st != BluetoothGatt.GATT_SUCCESS) { end(); return; } busy = false; next(); }
    @Override public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic x, int st) { if (g != gatt) return; busy = false; next(); }
    @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic x) {
      if (g != gatt) return; byte[] b = x.getValue();
      if (x.getUuid().toString().equals(FitPro.RX)) { if (b != null) fit(g, b.clone()); return; }
      if (!CH.equals(x.getUuid())) return; int v = HrPacket.parse(b); if (v > 0) out.ev(n, "hr", String.valueOf(v), "", false);
    }
  }
}
