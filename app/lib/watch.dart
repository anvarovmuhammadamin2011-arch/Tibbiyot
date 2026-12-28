import 'package:flutter/foundation.dart';

import 'engine.dart';
import 'hc.dart';
import 'state.dart';

/// Соат билан боғланиш: рухсат → ўқиш → AppState. Хато бўлса ҳам қўлда киритиш ишлайверади.
class Watch extends ChangeNotifier {
  Watch(this.src, this.app);
  final HealthSource src;
  final AppState app;
  static const maxDays = 30, _every = Duration(minutes: 15);
  HcStatus? status;
  bool busy = false;
  String? err;

  Future<void> check() async {
    try {
      status = await src.status();
    } catch (_) {
      status = HcStatus.none;
    }
    notifyListeners();
  }

  Future<void> install() => src.install();

  Future<bool> connect() => _run(() async {
    if (!await src.request()) {
      err = 'Рухсат берилмади. Health Connect’да рухсатни ёқинг.';
      return false;
    }
    return _read(maxDays);
  });

  Future<bool> sync() => _run(() => _read(maxDays));

  /// Илова очилганда: охирги ўқишдан кейинги кунлар, 15 дақиқада бир мартадан кўп эмас.
  Future<void> auto() async {
    final at = DateTime.tryParse(app.hcAt ?? '');
    if (!app.hcOn || at != null && app.clock().difference(at).abs() < _every) return;
    // олдинги кун ҳам қайта ўқилади: соат тундаги маълумотни кечикиб ёзади
    final n = at == null ? maxDays : dayNo(app.today) - dayNo(iso(at)) + 2;
    await _run(() => _read(n.clamp(2, maxDays)));
  }

  Future<void> disconnect() async {
    try {
      await src.revoke();
    } catch (e) {
      debugPrint('Health Connect узиш: ${e.runtimeType}');
    }
    err = null;
    app.dropHc();
    notifyListeners();
  }

  Future<bool> _read(int days) async {
    final x = await src.read(app.clock(), days);
    if (x == null) {
      err = 'Рухсат берилмади. Health Connect’да рухсатни ёқинг.';
      return false;
    }
    app.applyHc(x);
    return true;
  }

  Future<bool> _run(Future<bool> Function() f) async {
    if (busy) return false;
    busy = true;
    err = null;
    notifyListeners();
    try {
      return await f();
    } catch (e) {
      debugPrint('Health Connect: ${e.runtimeType}'); // қиймат ва матн логга чиқмайди
      err = 'Ўқиб бўлмади. Кейинроқ уриниб кўринг.';
      return false;
    } finally {
      busy = false;
      notifyListeners();
    }
  }
}
