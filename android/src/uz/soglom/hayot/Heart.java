package uz.soglom.hayot;

import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.os.*;
import java.util.*;

/** Соатдан стандарт Heart Rate хизмати (0x180D) орқали пульс. Ҳолат ва сақлаш JavaScript'да (maket/src/ble.js). Ҳамма иш асосий оқимда. */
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
      if (x == null) { StringBuilder l = new StringBuilder(); for (BluetoothGattService q : g.getServices()) l.append(q.getUuid()).append('\n'); drop(); out.ev(n, "no", l.toString().trim(), "", false); return; }
      BluetoothGattDescriptor d = x.getDescriptor(CFG);
      if (!g.setCharacteristicNotification(x, true)) { end(); return; }
      if (d != null) { d.setValue((x.getProperties() & BluetoothGattCharacteristic.PROPERTY_NOTIFY) != 0 ? BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE : BluetoothGattDescriptor.ENABLE_INDICATION_VALUE); if (!g.writeDescriptor(d)) { end(); return; } }
      out.ev(n, "wait", "", "", false);
    }
    @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int st) { if (g == gatt && st != BluetoothGatt.GATT_SUCCESS) end(); }
    @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic x) { if (g != gatt || !CH.equals(x.getUuid())) return; int v = HrPacket.parse(x.getValue()); if (v > 0) out.ev(n, "hr", String.valueOf(v), "", false); }
  }
}
