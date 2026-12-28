import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../ble.dart';
import '../link.dart';
import '../nav.dart';
import '../ui.dart';

class BleScreen extends StatefulWidget {
  const BleScreen({super.key});
  @override
  State<BleScreen> createState() => _BleScreenState();
}

class _BleScreenState extends State<BleScreen> {
  late final BleCheck c;
  late final BleLink link;

  @override
  void initState() {
    super.initState();
    c = BleCheck(context.read<BleSource>());
    link = context.read<BleLink>();
    WidgetsBinding.instance.addPostFrameCallback((_) => link.hold());
  }

  @override
  void dispose() {
    c.shut().whenComplete(link.release);
    c.dispose();
    super.dispose();
  }

  Future<void> _start() async {
    await link.hold();
    await c.start();
  }

  Future<void> _adopt() async {
    final d = c.dev;
    if (d == null) return;
    await c.shut();
    await link.choose(d);
    toast('Соат уланди');
    if (mounted) context.backFrom('ble');
  }

  static const _again = 'Қайта қидириш';

  List<Widget> _body() => switch (c.step) {
    BleStep.idle || BleStep.scan => [
      if (c.step == BleStep.scan) const _Busy('Қидирилмоқда…') else Btn(c.scanned ? _again : 'Соатни қидириш', i: 'search', on: _start),
      if (c.scanned && c.devices.isEmpty)
        const Info('Қурилма топилмади', 'Соат ёқилганини ва телефонга яқинлигини текширинг. Соат ўз иловасига уланган бўлса, иловани ёпинг ва қайта қидиринг.', k: 'w', i: 'alert'),
      if (c.devices.isNotEmpty) ...[
        const Sec('Соатингизни танланг'),
        for (final d in c.devices.values) Rw(d.name.isEmpty ? 'Heart Rate' : d.name, raw: true, i: 'watch', s: d.linked ? 'Телефонга уланган' : 'Яқинда топилди', on: () => c.pick(d)),
      ],
    ],
    BleStep.connect => const [_Busy('Уланмоқда…')],
    BleStep.wait => const [
      Info('Стандарт пульс хизмати бор', 'Энди сигнал кутиляпти. Соатни билагингизга тақинг ва унда пульс ўлчашни ёқинг.', i: 'pulse'),
      _Busy('Сигнал кутилмоқда…'),
    ],
    BleStep.yes => [
      Bx([
        Tx('Соатдан келяпти', st: ts(14.5, cLbl, bold)),
        Semantics(liveRegion: true, child: Tx('${c.bpm}', raw: true, st: ts(40, cInk, bold, 1.2))),
        Tx('зарба/дақ', st: ts(16, cMut)),
      ]),
      const Info('Бу соат тўғри келади', 'Пульсни Bluetooth орқали тўғридан-тўғри беряпти. Улансангиз, илова очиқ турганда пульс ўзи ёзилади. Унга баҳо берилмайди.', i: 'check'),
      Btn('Шу соатни улаш', i: 'watch', on: _adopt),
      Btn('Бошқа соат танлаш', k: 's', on: _start),
    ],
    BleStep.silent => [
      const Info('Хизмат бор, сигнал келмади', 'Соатда пульс хизмати бор, лекин 60 сонияда қиймат келмади. Соатни билакка тақиб, пульс ўлчашни ёқинг ва қайта уриниб кўринг.', k: 'w', i: 'alert'),
      ..._retry(),
    ],
    BleStep.no => [
      const Info('Стандарт пульс хизмати топилмади', 'Бу қурилма пульсни бошқа иловаларга стандарт усулда таклиф қилмаяпти. Пульсни қўлда киритинг.', k: 'w', i: 'alert'),
      const Btn('Юрак уришини киритиш', i: 'plus', go: 'hrentry'),
      if (c.services.isNotEmpty)
        Btn(
          'Хизматлар рўйхатини нусхалаш',
          k: 's',
          i: 'doc',
          on: () async {
            await Clipboard.setData(ClipboardData(text: c.services.join('\n')));
            toast('Нусха олинди');
          },
        ),
      Btn(_again, k: 's', i: 'search', on: _start),
    ],
    BleStep.off => [const Info('Bluetooth ўчиқ', 'Текшириш учун уни ёқинг.', k: 'w', i: 'alert'), Btn('Bluetooth’ни ёқиш', on: c.enable)],
    BleStep.denied => [
      const Info('Рухсат йўқ', 'Bluetooth рухсати берилмади. Телефон созламаларида шу илова учун «Яқин атрофдаги қурилмалар» рухсатини ёқинг.', k: 'w', i: 'alert'),
      Btn(_again, i: 'search', on: _start),
    ],
    BleStep.none => const [Info('Бу телефонда Bluetooth йўқ', 'Пульсни қўлда киритинг.', k: 'w', i: 'alert'), Btn('Юрак уришини киритиш', i: 'plus', go: 'hrentry')],
    BleStep.fail => [const Info('Уланиб бўлмади', 'Соат иловасини ёпинг, соатни телефонга яқинлаштиринг ва қайта уриниб кўринг.', k: 'w', i: 'alert'), ..._retry()],
    BleStep.lost => [const Info('Алоқа узилди', 'Соатни телефонга яқинлаштиринг ва қайта уриниб кўринг.', k: 'w', i: 'alert'), ..._retry()],
  };

  List<Widget> _retry() => [Btn(_again, i: 'search', on: _start)];

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: c,
    builder: (_, _) => Pg(
      'ble',
      t: 'Bluetooth орқали улаш',
      s: 'Аввал соат пульс бериши текширилади',
      children: [
        ..._body(),
        const Info('Қандай текширилади?', 'Илова соатга уланиб, стандарт пульс хизматини қидиради. Модель муҳим эмас: шу хизмати бор ҳар қандай соат ёки кўкрак датчиги мос келади.', i: 'watch'),
        const Info('Рухсатлар', 'Bluetooth фақат соатни топиш ва пульсни ўқиш учун ишлатилади. Android 11 ва ундан эски телефонда тизим жойлашув рухсатини ҳам сўрайди, илова жойлашувни ўқимайди.', i: 'lock'),
      ],
    ),
  );
}

class _Busy extends StatelessWidget {
  const _Busy(this.t);
  final String t;
  @override
  Widget build(BuildContext context) => Bx([
    Row(
      spacing: 14,
      children: [
        const SizedBox.square(dimension: 24, child: CircularProgressIndicator(color: cP, strokeWidth: 3)),
        Expanded(child: Tx(t, st: ts(16, cInk, bold))),
      ],
    ),
  ]);
}
