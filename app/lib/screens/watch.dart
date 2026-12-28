import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../engine.dart';
import '../hc.dart';
import '../i18n.dart';
import '../link.dart';
import '../state.dart';
import '../ui.dart';
import '../watch.dart';

class WatchScreen extends StatefulWidget {
  const WatchScreen({super.key});
  @override
  State<WatchScreen> createState() => _WatchScreenState();
}

class _WatchScreenState extends State<WatchScreen> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) => context.read<Watch>().check());
  }

  // Play Store'дан ўрнатиб қайтганда ҳолат янгиланади
  @override
  void didChangeAppLifecycleState(AppLifecycleState s) {
    if (s == AppLifecycleState.resumed) context.read<Watch>().check();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), w = context.watch<Watch>(), l = context.watch<BleLink>();
    return Pg(
      'watch',
      t: 'Соат маълумоти',
      s: 'Пульс, қадам ва уйқу ўзи ўқилади',
      children: [
        const Sec('Bluetooth орқали'),
        ...a.bleId == null ? const [Rw('Соатни Bluetooth орқали улаш', i: 'pulse', s: 'Пульс тўғридан-тўғри соатдан', go: 'ble')] : _ble(context, a, l),
        const Sec('Health Connect'),
        ...switch (w.status) {
          null => const [Center(child: CircularProgressIndicator(color: cP))],
          HcStatus.none => const [Info('Бу телефонда Health Connect йўқ', 'Android 9 ёки ундан янги телефон керак. Пульсни қўлда киритишингиз мумкин.', k: 'w', i: 'alert'), Btn('Юрак уришини киритиш', i: 'plus', go: 'hrentry')],
          HcStatus.install => [
            const Info('Аввал Health Connect’ни ўрнатинг', 'Android 13 ва ундан эски телефонда у алоҳида илова. Play Store’дан ўрнатиб, шу ерга қайтинг.', k: 'w', i: 'alert'),
            Btn('Ўрнатиш', i: 'plus', on: w.install),
          ],
          HcStatus.ready => a.hcOn ? _on(context, a, w) : _off(w),
        },
        const Sec('Қандай ишлайди?'),
        const Info('Соатдан автомат ўқиш', 'Соатингиз ўз иловаси орқали Health Connect’га ёзади, биз ўша ердан фақат ўқиймиз. Иловаси Health Connect’га ёзадиган ҳар қандай соат мос келади, моделнинг аҳамияти йўқ.', i: 'watch'),
        const Info('Соатим рўйхатда чиқмаса-чи?', 'Соат иловаси созламаларида Health Connect бўлимини қидиринг ва ёқинг. Бундай бўлим бўлмаса, соат уни қўлламайди: Bluetooth орқали улаб кўринг ёки пульсни қўлда киритинг.', i: 'search'),
        const Info('Нима ўқилади?', 'Юрак уриши, қадам ва уйқу, охирги 30 кун. Маълумот шу телефонда қолади, ҳеч қаерга юборилмайди.', i: 'lock'),
      ],
    );
  }

  List<Widget> _ble(BuildContext context, AppState a, BleLink l) {
    final m = a.of('hr').where((m) => m.ble).lastOrNull, d = m?.d == a.today ? m!.day : null;
    return [
      Bx([
        Tx(a.bleName.isEmpty ? 'Heart Rate' : a.bleName, raw: true, st: ts(17, cInk, bold)),
        Tx(switch (l.step) {
          LinkStep.live => 'Соатдан келяпти',
          LinkStep.connect => 'Уланмоқда…',
          LinkStep.wait => 'Сигнал кутилмоқда…',
          LinkStep.away => 'Соат топилмади, ўзи қайта уринади',
          LinkStep.blocked => 'Bluetooth ўчиқ ёки рухсат йўқ',
          LinkStep.off => 'Уланмаган',
        }, st: ts(14.5, l.step == LinkStep.live ? cP : cMut, bold)),
        const SizedBox(height: 6),
        if (l.bpm != null) Kv('Ҳозир', '${l.bpm} зарба/дақ'),
        Kv('Охирги ёзув', m == null ? 'Маълумот йўқ' : '${m.text} зарба/дақ • ${dshort(m.d)} ${m.tm}'),
        if (d != null) Tx('Бугун: ${d.min}–${d.max}, ўртача ${d.avg}', st: ts(13.5, cMut)),
      ]),
      if (l.step == LinkStep.wait) const Info('Соатда пульс ўлчашни ёқинг', 'Соатни билагингизга тақинг ва унда пульс ўлчашни ёқинг.', i: 'pulse'),
      if (l.step == LinkStep.away) const Info('Соатни яқинлаштиринг', 'Соат ўз иловасига уланган бўлса, ўша иловани ёпинг.', k: 'w', i: 'alert'),
      if (l.step == LinkStep.away || l.step == LinkStep.blocked || l.step == LinkStep.off) Btn('Қайта уланиш', i: 'sync', on: l.auto),
      const Info('Қачон ёзилади?', 'Илова очиқ турганда. Илова ёпилса, ўқиш тўхтайди ва кейинги очилишда ўзи давом этади.', i: 'clock'),
      Btn(
        'Bluetooth соатни узиш',
        k: 's',
        i: 'x',
        on: () => sheet(
          context,
          'Узилсинми?',
          (c) => [
            const Tx('Bluetooth орқали ўқилган пульс фақат шу иловада сақланади. Ўчирилса, тиклаб бўлмайди.'),
            for (final (t, k, e) in const [('Узиш, ёзувлар қолсин', 'p', false), ('Узиш ва ўчириш', 'd', true)])
              Btn(
                t,
                k: k,
                on: () async {
                  Navigator.pop(c);
                  await l.forget(erase: e);
                  toast('Соат узилди');
                },
              ),
          ],
        ),
      ),
    ];
  }

  Future<void> _connect(Watch w) async {
    if (await w.connect()) toast('Соат маълумоти янгиланди');
  }

  List<Widget> _off(Watch w) => [
    if (w.err != null) Info('Рухсат йўқ', w.err!, k: 'w', i: 'alert'),
    Btn(w.busy ? 'Янгиланмоқда…' : 'Улаш', i: 'sync', busy: w.busy, on: () => _connect(w)),
  ];

  List<Widget> _on(BuildContext context, AppState a, Watch w) {
    final hr = a.of('hr').where((m) => m.day != null && !m.ble).lastOrNull, d = hr != null && hr.d == a.today ? hr.day : null;
    final sl = (a.sleep.keys.toList()..sort()).lastOrNull, st = a.steps[a.today], at = DateTime.tryParse(a.hcAt ?? '');
    return [
      if (w.err != null) ...[Info('Рухсат йўқ', w.err!, k: 'w', i: 'alert'), Btn('Улаш', i: 'sync', busy: w.busy, on: () => _connect(w))],
      Bx([
        if (at != null) Tx('Уланган • охирги янгиланиш: ${ddot(iso(at))} ${hm(at)}', st: ts(14.5, cP, bold)),
        const SizedBox(height: 6),
        Kv('Юрак уриши', hr == null ? 'Маълумот йўқ' : '${hr.text} зарба/дақ • ${dshort(hr.d)} ${hr.tm}'),
        if (d != null) Tx('Бугун: ${d.min}–${d.max}, ўртача ${d.avg}', st: ts(13.5, cMut)),
        Kv('Бугун', st == null ? 'Маълумот йўқ' : '${numS(st)} қадам'),
        Kv('Охирги уйқу', sl == null ? 'Маълумот йўқ' : '${a.sleep[sl]!.min ~/ 60} соат ${a.sleep[sl]!.min % 60} дақиқа'),
        // илова номи ўгирилмайди
        if (a.hcApps.isNotEmpty) Tx('${L('Ёзаётган илова:')} ${a.hcApps.join(', ')}', raw: true, st: ts(13.5, cMut)),
      ]),
      if (hr == null) const Info('Пульс ҳали келмади', 'Рухсат бор, лекин Health Connect’да юрак уриши ёзуви йўқ. Соат иловасида Health Connect’га ёзиш ёқилганини текширинг.', k: 'w', i: 'alert'),
      Btn(
        w.busy ? 'Янгиланмоқда…' : 'Ҳозир янгилаш',
        i: 'sync',
        busy: w.busy,
        on: () async {
          if (await w.sync()) toast('Соат маълумоти янгиланди');
        },
      ),
      Btn(
        'Узиш',
        k: 's',
        i: 'x',
        on: () => sheet(
          context,
          'Узилсинми?',
          (c) => [
            const Tx('Соатдан ўқилган пульс, қадам ва уйқу шу иловадан ўчади. Health Connect ва соат иловасидаги маълумот қолади.'),
            Btn(
              'Узиш ва ўчириш',
              k: 'd',
              on: () async {
                Navigator.pop(c);
                await w.disconnect();
                toast('Соат узилди');
              },
            ),
          ],
        ),
      ),
    ];
  }
}
