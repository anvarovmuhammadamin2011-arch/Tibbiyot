import 'package:flutter/widgets.dart';
import 'package:go_router/go_router.dart';

/// Экранлар: id → (таб, орқага манзил). id лар веб макет билан бир хил.
const screens = <String, (String?, String?)>{
  'welcome': (null, null), 'language': (null, 'welcome'), 'disclaimer': (null, 'welcome'), 'setup': (null, 'disclaimer'), 'bodysetup': (null, 'setup'), //
  'home': ('home', null), 'health': ('health', null), 'food': ('food', null), 'activity': ('activity', null), 'profile': ('profile', null),
  'measure': ('health', 'health'), 'glucose': ('health', 'health'), 'glucoseentry': ('health', 'glucose'), 'result': ('health', 'health'), //
  'redalert': ('health', 'health'), 'bp': ('health', 'health'), 'bpentry': ('health', 'bp'), 'bmi': ('health', 'health'), 'weight': ('health', 'health'),
  'weightentry': ('health', 'weight'), 'hr': ('health', 'health'), 'hrentry': ('health', 'hr'), 'watch': ('health', 'hr'), 'ble': ('health', 'watch'), 'symptoms': ('health', 'health'),
  'symptoms2': ('health', 'symptoms'), 'symptomresult': ('health', 'health'), 'history': ('health', 'health'), 'report': ('health', 'health'),
  'passport': ('health', 'health'), 'documents': ('health', 'passport'), 'docreview': ('health', 'documents'), 'healthdisclaimer': ('health', 'health'),
  'emergency': ('profile', 'profile'), 'clinic': ('profile', 'emergency'), 'clinicedit': ('profile', 'clinic'), //
  // ҳали кўчирилмаган бўлимлар
  'plan': ('health', 'health'), 'diseases': ('health', 'health'), 'docsheet': ('health', 'health'), 'meds': ('profile', 'passport'),
};
const tabs = [
  ('home', 'home', 'Бош саҳифа'), ('heart', 'health', 'Саломатлик'), ('food', 'food', 'Овқат'), ('pulse', 'activity', 'Фаоллик'), ('user', 'profile', 'Профиль'), //
];

bool isRoot(String id) => screens[id]!.$1 == id;

extension Nav on BuildContext {
  void to(String id) => isRoot(id) ? go('/$id') : push('/$id');

  /// Сақлашдан кейин: киритиш экрани орқага йўлда қолмайди.
  void swap(String id) => isRoot(id) ? go('/$id') : pushReplacement('/$id');
  void backFrom(String id) => canPop() ? pop() : go('/${screens[id]!.$2 ?? 'health'}');
}
