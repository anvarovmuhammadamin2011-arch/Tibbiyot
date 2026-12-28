import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'ble.dart';
import 'link.dart';
import 'screens/ble.dart';
import 'screens/docs.dart';
import 'screens/entry.dart';
import 'screens/health.dart';
import 'screens/profile.dart';
import 'screens/report.dart';
import 'screens/survey.dart';
import 'screens/watch.dart';
import 'state.dart';
import 'ui.dart';
import 'watch.dart';

final builders = <String, Widget Function()>{
  'welcome': WelcomeScreen.new, 'language': LanguageScreen.new, 'disclaimer': DisclaimerScreen.new, 'setup': SetupScreen.new, 'bodysetup': BodySetupScreen.new, //
  'health': HealthScreen.new, 'measure': MeasureScreen.new, 'glucose': GlucoseScreen.new, 'result': ResultScreen.new, 'redalert': RedAlertScreen.new,
  'bp': BpScreen.new, 'bmi': BmiScreen.new, 'weight': WeightScreen.new, 'hr': HrScreen.new, 'watch': WatchScreen.new, 'ble': BleScreen.new,
  for (final t in ['glucose', 'bp', 'weight', 'hr']) '${t}entry': () => Entry(t),
  'symptoms': SymptomsScreen.new, 'symptoms2': Symptoms2Screen.new, 'symptomresult': SymptomResultScreen.new, 'history': HistoryScreen.new,
  'report': ReportScreen.new, 'passport': PassportScreen.new, 'documents': DocumentsScreen.new, 'docreview': DocReviewScreen.new,
  'healthdisclaimer': HealthDisclaimerScreen.new, 'profile': ProfileScreen.new, 'emergency': EmergencyScreen.new, 'clinic': ClinicScreen.new,
  'clinicedit': ClinicEditScreen.new,
  for (final (id, t) in const [('home', 'Бош саҳифа'), ('food', 'Овқатланиш'), ('activity', 'Фаоллик'), ('plan', 'Кунлик режа'), ('diseases', 'Касалликлар'), ('docsheet', 'Шифокорга саволлар'), ('meds', 'Дори эслатмалари')])
    id: () => SoonScreen(id, t),
};

const _open = {'welcome', 'language', 'disclaimer', 'setup', 'bodysetup'};

GoRouter router(AppState a, {String? at}) => GoRouter(
  initialLocation: at ?? (a.onboard ? '/health' : '/welcome'),
  // огоҳлантириш ва профилсиз ичкарига кирилмайди
  redirect: (_, s) => a.onboard || _open.contains(s.uri.path.replaceFirst('/', '')) ? null : '/welcome',
  errorBuilder: (_, _) => const HealthScreen(),
  routes: [
    for (final e in builders.entries)
      GoRoute(
        path: '/${e.key}',
        pageBuilder: (_, s) => CustomTransitionPage(
          key: s.pageKey,
          child: e.value(),
          transitionDuration: const Duration(milliseconds: 160),
          reverseTransitionDuration: const Duration(milliseconds: 120),
          transitionsBuilder: (_, an, _, c) => FadeTransition(opacity: an, child: c),
        ),
      ),
  ],
);

class HayotApp extends StatefulWidget {
  const HayotApp(this.state, this.watch, {super.key, this.at, required this.ble});
  final AppState state;
  final Watch watch;
  final BleSource ble;
  final String? at;
  @override
  State<HayotApp> createState() => _HayotAppState();
}

class _HayotAppState extends State<HayotApp> with WidgetsBindingObserver {
  late final _r = router(widget.state, at: widget.at);
  late final BleLink _link;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _link = BleLink(widget.ble, widget.state)..auto();
    widget.watch.auto();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState s) {
    if (s == AppLifecycleState.paused) _link.stop();
    if (s != AppLifecycleState.resumed) return;
    widget.state.refresh(); // ярим тундан ўтган бўлса «бугун» янгиланади
    widget.watch.auto();
    _link.auto();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _link.shut();
    _r.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => MultiProvider(
    providers: [
      ChangeNotifierProvider.value(value: widget.state),
      ChangeNotifierProvider.value(value: widget.watch),
      Provider.value(value: widget.ble),
      ChangeNotifierProvider.value(value: _link),
    ],
    child: MaterialApp.router(routerConfig: _r, scaffoldMessengerKey: messenger, theme: theme(), title: 'Соғлом ҳаёт 30+', debugShowCheckedModeBanner: false),
  );
}
