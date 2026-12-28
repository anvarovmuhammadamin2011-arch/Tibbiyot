import 'dart:async';

import 'package:flutter/foundation.dart';

import 'ble.dart';
import 'hc.dart';
import 'state.dart';

/// off — соат танланмаган ёки илова ёпиқ; away — топилмади ёки алоқа узилди; blocked — Bluetooth ўчиқ ёки рухсат йўқ.
enum LinkStep { off, connect, wait, live, away, blocked }

/// Эслаб қолинган соатдан Bluetooth орқали пульс. Фақат илова очиқ турганда ишлайди, фон хизмати йўқ.
class BleLink extends ChangeNotifier {
  BleLink(this.src, this.app);
  final BleSource src;
  final AppState app;
  static const saveEvery = Duration(seconds: 30), stale = Duration(seconds: 15), retry = Duration(seconds: 30), findFor = Duration(seconds: 15);

  LinkStep step = LinkStep.off;

  /// Ҳозирги қиймат. Сигнал 15 сония келмаса null: эски рақам «ҳозир» деб кўрсатилмайди.
  int? bpm;

  bool _hold = false, _dead = false;
  int _run = 0, _fails = 0;
  Timer? _next, _save, _old;
  Completer<void>? _find;
  final _subs = <StreamSubscription<void>>[];
  Map<String, HrDay> _buf = {};
  Future<void> _job = Future.value();

  bool get _busy => step == LinkStep.connect || step == LinkStep.wait || step == LinkStep.live;

  void _set(LinkStep s) {
    if (_dead) return;
    step = s;
    notifyListeners();
  }

  Future<void> _quiet(Future<void> Function() f) async {
    try {
      await f();
    } catch (e) {
      debugPrint('Bluetooth: ${e.runtimeType}');
    }
  }

  /// Илова очилганда ёки «Қайта уланиш» босилганда.
  Future<void> auto() async {
    _fails = 0;
    await _begin();
  }

  Future<void> _begin() async {
    final id = app.bleId;
    if (id == null || _hold || _dead || _busy) return;
    _next?.cancel();
    final r = ++_run;
    _set(LinkStep.connect);
    // навбат: олдинги уланиш тўлиқ ёпилмагунча янгиси бошланмайди
    await (_job = _job.then((_) => _open(r, id)));
  }

  Future<void> _open(int r, String id) async {
    if (r != _run) return;
    try {
      final p = await src.prepare(ask: false);
      if (r != _run) return;
      if (p != BleReady.ok) return _later(LinkStep.blocked);
      ({bool hr, List<String> services}) x;
      try {
        x = await src.inspect(id);
      } catch (_) {
        if (r != _run) return;
        // манзил телефон хотирасидан чиққан бўлса, уланишдан олдин соат эфирда кўриниши керак
        await _quiet(() => src.close(id));
        if (r != _run) return;
        await _seen(id);
        if (r != _run) return;
        x = await src.inspect(id);
      }
      if (r != _run) return await _quiet(() => src.close(id));
      if (!x.hr) throw StateError('hr');
      _set(LinkStep.wait);
      _subs
        ..add(src.lost(id).listen((_) => _drop(r, id)))
        ..add(src.pulse(id).listen((v) => _value(r, v), onError: (Object _) => _drop(r, id)));
      _save = Timer.periodic(saveEvery, (_) => _flush());
    } catch (e) {
      debugPrint('Bluetooth: ${e.runtimeType}');
      await _drop(r, id);
    }
  }

  Future<void> _seen(String id) async {
    final c = _find = Completer<void>();
    final s = src.scan().listen((d) {
      if (d.id == id && !c.isCompleted) c.complete();
    }, onError: (Object e) {
      if (!c.isCompleted) c.completeError(e);
    });
    try {
      await c.future.timeout(findFor);
    } finally {
      _find = null;
      unawaited(s.cancel());
      await _quiet(src.stopScan);
    }
  }

  void _value(int r, int? v) {
    if (r != _run || v == null) return;
    foldHr(_buf, [(app.clock(), v)]);
    final first = step != LinkStep.live;
    bpm = v;
    _fails = 0;
    _old?.cancel();
    _old = Timer(stale, () {
      if (r != _run) return;
      bpm = null;
      _flush();
      _set(LinkStep.wait);
    });
    if (first) _flush();
    _set(LinkStep.live);
  }

  /// Ҳар сонияда эмас, 30 сонияда бир ёзилади.
  void _flush() {
    if (_buf.isEmpty) return;
    final b = _buf;
    _buf = {};
    app.applyBle(b);
  }

  void _clear() {
    for (final t in [_next, _save, _old]) {
      t?.cancel();
    }
    for (final s in _subs) {
      unawaited(s.cancel());
    }
    _subs.clear();
    bpm = null;
    _flush();
  }

  Future<void> _drop(int r, String id) async {
    if (r != _run) return;
    final n = ++_run;
    _clear();
    _set(LinkStep.away);
    await _quiet(() => src.close(id));
    if (n == _run) _later(LinkStep.away);
  }

  /// Қайта уриниш оралиғи узайиб боради (30 с → 4 дақиқа): соат ёнда бўлмаса батарея бекор кетмасин.
  void _later(LinkStep s) {
    _next?.cancel();
    _next = Timer(retry * (1 << _fails.clamp(0, 3)), _begin);
    _fails++;
    _set(s);
  }

  Future<void> stop() async {
    final id = app.bleId, on = step != LinkStep.off;
    _run++;
    _clear();
    if (on) _set(LinkStep.off);
    if (_find case final c? when !c.isCompleted) c.complete();
    if (id != null && on) await _quiet(() => src.close(id));
    await _quiet(() => _job.timeout(const Duration(seconds: 5)));
  }

  /// Илова ёпилди: ёзилмагани сақланади, соат бўшатилади.
  Future<void> shut() {
    final f = stop();
    _dead = true;
    dispose();
    return f;
  }

  /// Текширув экрани очиқ: соатга битта уланиш бўлиши керак.
  Future<void> hold() {
    _hold = true;
    return stop();
  }

  Future<void> release() {
    _hold = false;
    return auto();
  }

  Future<void> choose(BleDev d) async {
    await stop();
    app.setBle(d.id, d.name);
    unawaited(release()); // уланиш фонда, экран кутиб турмайди
  }

  Future<void> forget({required bool erase}) async {
    await stop();
    app.dropBle(erase: erase);
  }
}
