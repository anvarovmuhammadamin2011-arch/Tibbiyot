import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app.dart';
import 'ble.dart';
import 'engine.dart';
import 'hc.dart';
import 'i18n.dart';
import 'state.dart';
import 'watch.dart';

class PrefsStore implements Store {
  static const _k = 'soglom_state_v5';
  final _p = SharedPreferencesAsync();
  @override
  Future<String?> read() => _p.getString(_k);
  @override
  Future<void> write(String v) => _p.setString(_k, v);
  @override
  Future<void> keepBad(String v) => _p.setString('${_k}_bad', v);
}

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final l = await Future.wait([rootBundle.loadString('assets/medical_rules.json'), rootBundle.loadString('assets/ru_map.json')]);
  ruMap = Map.from(jsonDecode(l[1]));
  final state = AppState(Rules(jsonDecode(l[0])), PrefsStore());
  await state.load();
  runApp(HayotApp(state, Watch(HealthConnect(), state), ble: Bluetooth()));
}
