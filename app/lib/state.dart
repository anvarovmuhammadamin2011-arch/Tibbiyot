import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'engine.dart';
import 'hc.dart';
import 'i18n.dart' as i18n;

const unknown = 'Билмайман';

class Metric {
  Metric({required this.id, required this.type, required this.d, required this.tm, required this.v, this.v2, this.ctx, this.p, this.day, this.ble = false});
  final int id;
  final String type, d, tm;
  double v;
  double? v2;
  final String? ctx;
  final int? p;

  /// Соатдан ўқилган кун хулосаси. null — қўлда киритилган.
  final HrDay? day;

  /// Bluetooth орқали ўқилган. Health Connect қайта ўқилганда ўчмайди: нусхаси бошқа жойда йўқ.
  final bool ble;

  factory Metric.fromJson(Map<String, dynamic> j) => Metric(
    id: j['id'], type: j['type'], d: j['d'], tm: j['tm'], v: (j['v'] as num).toDouble(), v2: (j['v2'] as num?)?.toDouble(), //
    ctx: j['ctx'], p: j['p'], day: j['hc'] == null ? null : HrDay.fromJson(j['hc']), ble: j['ble'] == true,
  );
  Map<String, dynamic> toJson() => {'id': id, 'type': type, 'd': d, 'tm': tm, 'v': v, 'v2': v2, 'ctx': ctx, 'p': p, if (day != null) 'hc': day!.toJson(), if (ble) 'ble': true};

  String get text => switch (type) {
    'bp' => '${v.round()}/${v2!.round()}',
    'waist' || 'hr' => trimNum(v),
    _ => v.toStringAsFixed(1),
  };
  String get unit => units[type]!;
  String get key => d + tm;
}

const units = {'glucose': 'ммоль/л', 'bp': 'мм сим. уст.', 'weight': 'кг', 'waist': 'см', 'hr': 'зарба/дақ'};

class Profile {
  String name = '', region = '', mahalla = '', sex = 'Аёл', diab = unknown, fbp = unknown;
  int? year;
  double? h, w, waist;
  bool preg = false;
  bool get male => sex == 'Эркак';

  Profile();
  Profile.fromJson(Map<String, dynamic> j)
    : name = j['name'], region = j['region'], mahalla = j['mahalla'], sex = j['sex'], diab = j['diab'], fbp = j['fbp'], //
      year = j['year'], h = (j['h'] as num?)?.toDouble(), w = (j['w'] as num?)?.toDouble(), waist = (j['waist'] as num?)?.toDouble(), preg = j['preg'];
  Map<String, dynamic> toJson() => {
    'name': name, 'region': region, 'mahalla': mahalla, 'sex': sex, 'diab': diab, 'fbp': fbp, 'year': year, 'h': h, 'w': w, 'waist': waist, 'preg': preg, //
  };
}

/// Диск: битта калит, битта JSON.
abstract interface class Store {
  Future<String?> read();
  Future<void> write(String v);

  /// Ўқиб бўлмаган эски ёзув четга олинади, устидан ёзилмайди.
  Future<void> keepBad(String v);
}

class AppState extends ChangeNotifier {
  AppState(this.rules, this.store, {DateTime Function()? clock}) : clock = clock ?? DateTime.now;
  static const version = 5;
  final Rules rules;
  final Store store;
  final DateTime Function() clock;

  bool onboard = false;
  Profile profile = Profile();
  List<Metric> metrics = [];
  int _nid = 1, surveys = 0;
  Map<String, String> sym = _blankSym();
  List<Map<String, dynamic>> docs = [];
  List<String> visits = [];
  String clinicName = 'Оилавий поликлиника', clinicPhone = '';

  /* соат (Health Connect) */
  bool hcOn = false;
  String? hcAt;
  Map<String, int> steps = {};
  Map<String, SleepNight> sleep = {};
  List<String> hcApps = [];

  /* Bluetooth орқали уланган соат */
  String? bleId;
  String bleName = '';
  bool get watchOn => hcOn || bleId != null;

  /* экранлар орасидаги вақтинчалик танлов, сақланмайди */
  Metric? lastSaved;
  int glucosePeriod = 7, reportPeriod = 30;
  String historyFilter = 'all';

  static Map<String, String> _blankSym() => {for (final k in ['dry', 'sleepy', 'tired', 'thirst', 'head']) k: unknown};
  String get today => iso(clock());
  String get now => hm(clock());

  Future<void> load() async {
    final raw = await store.read();
    if (raw == null) return;
    try {
      _parse(jsonDecode(raw));
    } catch (e) {
      debugPrint('Ҳолат ўқилмади: ${e.runtimeType}');
      await store.keepBad(raw);
      _reset();
    }
  }

  void _reset() {
    i18n.lang = 'cy';
    onboard = hcOn = false;
    profile = Profile();
    metrics = [];
    docs = [];
    visits = [];
    hcApps = [];
    steps = {};
    sleep = {};
    hcAt = bleId = null;
    bleName = '';
    sym = _blankSym();
    _nid = 1;
    surveys = 0;
  }

  void _parse(Map<String, dynamic> j) {
    if (j['v'] != version) throw const FormatException('version');
    i18n.lang = j['lang'];
    onboard = j['onboard'];
    profile = Profile.fromJson(j['profile']);
    metrics = [for (final m in j['metrics']) Metric.fromJson(m)];
    _nid = j['nid'];
    surveys = j['surveys'];
    sym = Map.from(j['sym']);
    docs = [for (final d in j['docs']) Map.from(d)];
    visits = List.from(j['visits']);
    clinicName = j['clinic']['n'];
    clinicPhone = j['clinic']['t'];
    final hc = j['hc'] as Map<String, dynamic>;
    hcOn = hc['on'];
    hcAt = hc['at'];
    steps = Map.from(hc['steps']);
    sleep = {for (final e in (hc['sleep'] as Map).entries) e.key as String: SleepNight.fromJson(e.value)};
    hcApps = List.from(hc['apps']);
    bleId = j['ble']?['id']; // 0.2 ёзувида бу калит йўқ
    bleName = j['ble']?['n'] ?? '';
  }

  Map<String, dynamic> toJson() => {
    'v': version, 'lang': i18n.lang, 'onboard': onboard, 'profile': profile.toJson(), 'metrics': metrics, 'nid': _nid, 'surveys': surveys, 'sym': sym, //
    'docs': docs, 'visits': visits, 'clinic': {'n': clinicName, 't': clinicPhone},
    'hc': {'on': hcOn, 'at': hcAt, 'steps': steps, 'sleep': sleep, 'apps': hcApps},
    if (bleId != null) 'ble': {'id': bleId, 'n': bleName},
  };

  Future<void> _tail = Future.value();

  /// Ўзгартириш → сақлаш → экранни янгилаш. Ёзувлар навбат билан, эскиси янгисини босиб кетмайди.
  void update(void Function() f) {
    f();
    final j = jsonEncode(toJson());
    _tail = _tail.then((_) => store.write(j)).catchError((Object e) => debugPrint('Сақлаш хатоси: ${e.runtimeType}'));
    notifyListeners();
  }

  Future<void> flush() => _tail;
  void refresh() => notifyListeners();

  /* ---- ўлчовлар ---- */
  List<Metric> of(String t) => metrics.where((m) => m.type == t).toList()..sort((a, b) => a.key != b.key ? a.key.compareTo(b.key) : a.id - b.id);
  Metric? last(String t) => of(t).lastOrNull;
  List<Metric> within(String t, int n) => of(t).where((m) => dayNo(today) - dayNo(m.d) < n).toList();

  /// Кунига битта нуқта: ўша куннинг охирги ўлчови.
  List<(String, double)> daily(String t, int n, [double? Function(Metric)? f]) {
    final o = <String, double>{};
    for (final m in within(t, n)) {
      o[m.d] = (f ?? (m) => m.v)(m)!;
    }
    return [for (final e in o.entries) (e.key, e.value)];
  }

  Metric add(String type, double v, {double? v2, String? ctx, int? p, required String d, required String tm, HrDay? day, bool ble = false}) {
    final m = Metric(id: _nid++, type: type, d: d, tm: tm, v: v, v2: v2, ctx: ctx, p: p, day: day, ble: ble);
    metrics.add(m);
    if (day == null) lastSaved = m;
    return m;
  }

  Eval evalBmi(double? h, double? w) => rules.bmi(h, w, preg: profile.preg);
  Eval evalWaist(double? v) => rules.waist(v, male: profile.male, preg: profile.preg);

  /// Юрак уришига баҳо берилмайди: текширилган чегара йўқ.
  Eval stat(Metric? m) => switch (m?.type) {
    null || 'hr' => rules.none,
    'weight' => evalBmi(profile.h, m!.v),
    'waist' => evalWaist(m!.v),
    _ => rules.metric(m!.type, m.ctx, m.v, m.v2 ?? double.nan),
  };

  String get surveyStatus => rules.survey(
    [for (final k in ['dry', 'sleepy', 'tired', 'thirst', 'head']) sym[k]!], //
    diab: profile.diab, fbp: profile.fbp, preg: profile.preg, age: profile.year == null ? null : clock().year - profile.year!,
    bmi: profile.h == null || profile.w == null ? null : bmiVal(profile.h!, profile.w!),
  );

  /// Умумий ҳолат: охирги ўлчовлар ичидаги энг оғири.
  ({String s, List<({String n, Eval e, Metric? m})> l}) get overall {
    final g = last('glucose'), b = last('bp'), w = last('waist')?.v ?? profile.waist;
    final l = <({String n, Eval e, Metric? m})>[
      if (g != null) (n: 'Глюкоза', e: stat(g), m: g),
      if (b != null) (n: 'Қон босими', e: stat(b), m: b),
      if (profile.h != null && profile.w != null) (n: 'ТВИ', e: evalBmi(profile.h, profile.w), m: null),
      if (w != null) (n: 'Бел айланаси', e: evalWaist(w), m: null),
    ];
    final s = ['red', 'yellow', 'green'].where((c) => l.any((x) => x.e.status == c)).firstOrNull ?? 'gray';
    final top = l.where((x) => x.e.status == s).toList();
    return (s: s, l: [...top.where((x) => x.e.urgent), ...top.where((x) => !x.e.urgent)]);
  }

  /* ---- соат ---- */
  /// Ўқилган кунлар эскисини алмаштиради, қўлда киритилган ўлчовларга тегмайди.
  void applyHc(HcData x) => update(() {
    final t = today;
    hcOn = true;
    hcAt = '$t $now';
    hcApps = {...hcApps, ...x.apps}.toList();
    metrics.removeWhere((m) => m.day != null && !m.ble && m.d.compareTo(x.from) >= 0 && x.hr != null);
    x.hr?.forEach((d, h) => add('hr', h.last.toDouble(), d: d, tm: h.tm, day: h));
    if (x.steps != null) steps.addAll(x.steps!);
    if (x.sleep != null) sleep.addAll(x.sleep!);
    _purge();
  });

  void _purge() {
    final old = dshift(today, -90);
    metrics.removeWhere((m) => m.day != null && m.d.compareTo(old) < 0);
    steps.removeWhere((d, _) => d.compareTo(old) < 0);
    sleep.removeWhere((d, _) => d.compareTo(old) < 0);
  }

  void setBle(String id, String name) => update(() {
    bleId = id;
    bleName = name;
  });

  /// Кун хулосасига қўшилади, қўлда киритилганига ва Health Connect'никига тегмайди.
  void applyBle(Map<String, HrDay> x) => update(() {
    x.forEach((d, h) {
      final i = metrics.indexWhere((m) => m.ble && m.d == d), day = i < 0 ? h : (metrics.removeAt(i).day!..join(h));
      add('hr', day.last.toDouble(), d: d, tm: day.tm, day: day, ble: true);
    });
    _purge();
  });

  void dropBle({required bool erase}) => update(() {
    bleId = null;
    bleName = '';
    if (erase) metrics.removeWhere((m) => m.ble);
  });

  void dropHc() => update(() {
    hcOn = false;
    hcAt = null;
    hcApps = [];
    steps = {};
    sleep = {};
    metrics.removeWhere((m) => m.day != null && !m.ble);
  });
}
