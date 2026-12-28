import 'package:flutter/foundation.dart';
import 'package:health/health.dart';

import 'engine.dart';

/// Соатдан келган бир кунлик пульс хулосаси. Минглаб нуқта сақланмайди.
class HrDay {
  HrDay(int bpm, DateTime t, {this.n = 1}) : last = bpm, min = bpm, max = bpm, _sum = bpm, _t = t, tm = hm(t);
  HrDay.fromJson(Map<String, dynamic> j) : last = j['l'], min = j['a'], max = j['b'], _sum = j['s'], n = j['n'], tm = j['t'], _t = DateTime(0);
  Map<String, dynamic> toJson() => {'l': last, 'a': min, 'b': max, 's': _sum, 'n': n, 't': tm};
  int last, min, max, n, _sum;
  String tm;
  DateTime _t;
  int get avg => (_sum / n).round();

  void push(int bpm, DateTime t) {
    if (bpm < min) min = bpm;
    if (bpm > max) max = bpm;
    _sum += bpm;
    n++;
    if (!t.isBefore(_t)) {
      last = bpm;
      _t = t;
      tm = hm(t);
    }
  }

  /// Шу куннинг кейинги бўлаги қўшилади.
  void join(HrDay o) {
    if (o.min < min) min = o.min;
    if (o.max > max) max = o.max;
    _sum += o._sum;
    n += o.n;
    if (!o._t.isBefore(_t)) {
      last = o.last;
      _t = o._t;
      tm = o.tm;
    }
  }
}

class SleepNight {
  const SleepNight(this.bed, this.wake, this.min);
  SleepNight.fromJson(Map<String, dynamic> j) : bed = j['b'], wake = j['w'], min = j['m'];
  Map<String, dynamic> toJson() => {'b': bed, 'w': wake, 'm': min};
  final String bed, wake;
  final int min;
}

/// null — ўша турга рухсат йўқ (бўш эмас).
class HcData {
  HcData({required this.from, this.hr, this.steps, this.sleep, this.apps = const {}});
  final String from;
  final Map<String, HrDay>? hr;
  final Map<String, int>? steps;
  final Map<String, SleepNight>? sleep;
  final Set<String> apps;
}

enum HcStatus { ready, install, none }

abstract interface class HealthSource {
  Future<HcStatus> status();
  Future<void> install();
  Future<bool> request();
  Future<void> revoke();
  Future<HcData?> read(DateTime now, int days);
}

/// Кунларга йиғиш, платформасиз (тестда текширилади).
Map<String, HrDay> foldHr(Map<String, HrDay> o, Iterable<(DateTime, num)> l) {
  for (final (t, v) in l) {
    final b = v.round(), d = iso(t);
    if (b < 30 || b > 250) continue; // қўлда киритишдаги чегара билан бир хил: датчик хатоси ўтмайди
    final h = o[d];
    h == null ? o[d] = HrDay(b, t) : h.push(b, t);
  }
  return o;
}

/// Уйғонган кунга ёзилади. Бир кунда бир нечта бўлса, энг узуни (кундузги мизғиш тунни босмайди).
Map<String, SleepNight> foldSleep(Iterable<(DateTime, DateTime)> l) {
  final o = <String, SleepNight>{};
  for (final (a, b) in l) {
    final m = b.difference(a).inMinutes, d = iso(b);
    if (m > 0 && m <= 1440 && m > (o[d]?.min ?? 0)) o[d] = SleepNight(hm(a), hm(b), m);
  }
  return o;
}

/// Health Connect. Фақат ўқиш; қайси соат ёзганининг аҳамияти йўқ.
class HealthConnect implements HealthSource {
  final _h = Health();
  static const _types = [HealthDataType.HEART_RATE, HealthDataType.STEPS, HealthDataType.SLEEP_SESSION];
  static bool get _android => defaultTargetPlatform == TargetPlatform.android;

  @override
  Future<HcStatus> status() async {
    if (!_android) return HcStatus.none;
    await _h.configure();
    return switch (await _h.getHealthConnectSdkStatus()) {
      HealthConnectSdkStatus.sdkAvailable => HcStatus.ready,
      HealthConnectSdkStatus.sdkUnavailableProviderUpdateRequired => HcStatus.install,
      _ => HcStatus.none,
    };
  }

  @override
  Future<void> install() => _h.installHealthConnect();
  @override
  Future<bool> request() => _h.requestAuthorization(_types);
  @override
  Future<void> revoke() => _h.revokePermissions();

  Future<bool> _can(HealthDataType t) async => await _h.hasPermissions([t]) ?? false;

  /// Ҳеч қайси турга рухсат бўлмаса null.
  @override
  Future<HcData?> read(DateTime now, int days) async {
    final from = DateTime(now.year, now.month, now.day - days + 1), apps = <String>{};
    final hrOk = await _can(HealthDataType.HEART_RATE), stOk = await _can(HealthDataType.STEPS), slOk = await _can(HealthDataType.SLEEP_SESSION);
    if (!hrOk && !stOk && !slOk) return null;
    final hr = <String, HrDay>{};
    if (hrOk) {
      // саҳифалаб: доимий ўлчайдиган соатда ойига ўн минглаб нуқта бўлади
      await for (final p in _h.getHealthDataPages(types: [HealthDataType.HEART_RATE], startTime: from, endTime: now)) {
        foldHr(hr, [for (final x in p.points) (x.dateFrom, (x.value as NumericHealthValue).numericValue)]);
        apps.addAll(p.points.map((x) => x.sourceName));
      }
    }
    final st = <String, int>{};
    if (stOk) {
      for (var i = 0; i < days; i++) {
        final a = DateTime(from.year, from.month, from.day + i), b = DateTime(from.year, from.month, from.day + i + 1);
        final n = await _h.getTotalStepsInInterval(a, b.isAfter(now) ? now : b); // телефон ва соат такрори қўшилмайди
        if (n > 0) st[iso(a)] = n;
      }
    }
    var sl = <String, SleepNight>{};
    if (slOk) {
      final l = await _h.getHealthDataFromTypes(types: [HealthDataType.SLEEP_SESSION], startTime: from, endTime: now);
      sl = foldSleep([for (final x in l) (x.dateFrom, x.dateTo)]);
      apps.addAll(l.map((x) => x.sourceName));
    }
    return HcData(from: iso(from), hr: hrOk ? hr : null, steps: stOk ? st : null, sleep: slOk ? sl : null, apps: apps);
  }
}
