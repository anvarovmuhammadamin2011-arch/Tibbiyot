import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../engine.dart';
import '../nav.dart';
import '../state.dart';
import '../ui.dart';

bool lim(double? v, double a, double b) => v != null && v >= a && v <= b;
double r1(double v) => (v * 10).round() / 10;
const dteErr = 'Сана нотўғри. Намуна: 23.12.2026 • 08:20 (келажак эмас)';
const ctxName = {'fasting': 'Оч қоринга', 'after_meal': 'Овқатдан сўнг'};

class Fail implements Exception {
  const Fail(this.m, this.f);
  final String m;

  /// Қайси майдон қизаради.
  final String f;
}

/// Тўртта киритиш экрани битта формада: фарқи фақат майдонлар ва текширувда.
class Entry extends StatefulWidget {
  const Entry(this.type, {super.key});
  final String type;
  @override
  State<Entry> createState() => _EntryState();
}

class _EntryState extends State<Entry> {
  final v = TextEditingController(), v2 = TextEditingController(), pulse = TextEditingController(), dtm = TextEditingController();
  String mode = 'fasting';
  Fail? e;

  @override
  void initState() {
    super.initState();
    final a = context.read<AppState>();
    dtm.text = widget.type == 'weight' ? ddot(a.today) : '${ddot(a.today)} • ${a.now}';
  }

  @override
  void dispose() {
    for (final c in [v, v2, pulse, dtm]) {
      c.dispose();
    }
    super.dispose();
  }

  /// Ёзаётганда чироқ дарҳол ёнади.
  String _live(AppState a) {
    final x = nval(v.text), y = nval(v2.text);
    return switch (widget.type) {
      'glucose' when lim(x, 1, 35) => a.rules.metric('glucose', mode, r1(x!)).status,
      'bp' when lim(x, 50, 300) && lim(y, 30, 200) && x! > y! => a.rules.metric('bp', null, x, y).status,
      'weight' when lim(x, 30, 250) => a.evalBmi(a.profile.h, x).status,
      _ => 'gray',
    };
  }

  void _save() {
    final a = context.read<AppState>(), t = widget.type, x = nval(v.text), y = nval(v2.text), w = parseDt(dtm.text, a.today);
    try {
      final p = pulse.text.trim().isEmpty ? null : nval(pulse.text) ?? -1;
      switch (t) {
        case 'glucose' when !lim(x, 1, 35):
          throw const Fail('Глюкоза 1.0–35.0 ммоль/л оралиғида бўлсин', 'v');
        case 'bp':
          if (!lim(x, 50, 300)) throw const Fail('Юқори босим 50–300 оралиғида бўлсин', 'v');
          if (!lim(y, 30, 200)) throw const Fail('Паст босим 30–200 оралиғида бўлсин', 'v2');
          if (x! <= y!) throw const Fail('Юқори босим пастки босимдан катта бўлиши керак', 'v');
          if (p != null && !lim(p, 30, 250)) throw const Fail('Пульс 30–250 оралиғида бўлсин', 'pulse');
        case 'weight' when !lim(x, 30, 250):
          throw const Fail('Вазн 30–250 кг оралиғида бўлсин', 'v');
        case 'hr' when !lim(x, 30, 250) || x! % 1 != 0:
          throw const Fail('Юрак уриши 30–250 зарба/дақиқа оралиғида бўлсин', 'v');
      }
      if (w == null) throw const Fail(dteErr, 'dtm');
      late Metric m;
      a.update(() {
        m = switch (t) {
          'bp' => a.add(t, x!.roundToDouble(), v2: y!.roundToDouble(), p: p?.round(), d: w.d, tm: w.tm),
          'glucose' => a.add(t, r1(x!), ctx: mode, d: w.d, tm: w.tm),
          _ => a.add(t, r1(x!), d: w.d, tm: w.tm),
        };
        if (t == 'weight' && identical(a.last('weight'), m)) a.profile.w = m.v;
      });
      if (t == 'hr') {
        toast('Юрак уриши қайд этилди');
        return context.swap('hr');
      }
      context.swap(a.stat(m).status == 'red' && t != 'weight' ? 'redalert' : 'result');
    } on Fail catch (x) {
      setState(() => e = x);
    }
  }

  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), t = widget.type;
    Widget f(String l, TextEditingController c, String id, {bool num = true, int? max}) => Fld(l, c, num: num, max: max, bad: e?.f == id, on: () => setState(() => e = null));
    return Pg(
      '${t}entry',
      t: const {'glucose': 'Глюкоза киритиш', 'bp': 'Қон босимини киритиш', 'weight': 'Вазнни киритиш', 'hr': 'Юрак уришини киритиш'}[t],
      children: [
        if (t == 'glucose') ...[
          f('Натижа (ммоль/л)', v, 'v'),
          const Sec('Ўлчов вақти'),
          Pick([for (final c in ctxName.entries) (c.key, c.value)], mode, (k) => setState(() => mode = k), seg: true),
        ],
        if (t == 'bp') ...[
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            spacing: 12,
            children: [
              Expanded(child: f('Юқори (систолик)', v, 'v')),
              Expanded(child: f('Паст (диастолик)', v2, 'v2')),
            ],
          ),
          f('Пульс (ихтиёрий)', pulse, 'pulse'),
        ],
        if (t == 'weight') f('Вазн (кг)', v, 'v'),
        if (t == 'hr') f('Юрак уриши (зарба/дақиқа)', v, 'v', max: 3),
        f(t == 'weight' ? 'Сана' : 'Сана ва вақт', dtm, 'dtm', num: false),
        if (e != null) Err(e!.m),
        if (t != 'hr') Bx([Lamps(_live(a))]),
        ...switch (t) {
          'glucose' => const [Info('Ўлчов контексти муҳим', 'Овқатдан кейинги вақтни ва ўзингизни қандай ҳис қилаётганингизни қайд этинг.')],
          'bp' => const [Info('Ўлчовни қайд этинг', 'Натижа билан бирга аломатлар ва шифокор кўрсатмаларини ҳисобга олиш муҳим.')],
          'hr' => const [Info('Соатдан ўқинг', 'Ақлли соат ёки пульсометр кўрсатган рақамни киритинг, тахминан эмас. Илова баҳо бермайди.')],
          _ => const [],
        },
        Btn(t == 'glucose' ? 'Натижани сақлаш' : 'Сақлаш', on: _save),
      ],
    );
  }
}

/// Ўлчовни кўриш, тузатиш, ўчириш.
void metricSheet(BuildContext context, Metric m) {
  final a = context.read<AppState>();
  sheet(context, '${m.text} ${m.unit}', (c) => [_Edit(a, m)]);
}

class _Edit extends StatefulWidget {
  const _Edit(this.a, this.m);
  final AppState a;
  final Metric m;
  @override
  State<_Edit> createState() => _EditState();
}

class _EditState extends State<_Edit> {
  late final m = widget.m, a = widget.a;
  late final v = TextEditingController(text: m.type == 'bp' ? trimNum(m.v) : m.text), v2 = TextEditingController(text: m.v2 == null ? '' : trimNum(m.v2!));
  Fail? e;

  @override
  void dispose() {
    v.dispose();
    v2.dispose();
    super.dispose();
  }

  void _save() {
    final x = nval(v.text), y = nval(v2.text);
    final (lo, hi) = const {'glucose': (1.0, 35.0), 'bp': (50.0, 300.0), 'weight': (30.0, 250.0), 'waist': (40.0, 200.0), 'hr': (30.0, 250.0)}[m.type]!;
    if (!lim(x, lo, hi)) return setState(() => e = Fail('${trimNum(lo)}–${trimNum(hi)} оралиғида киритинг', 'v'));
    if (m.type == 'bp' && (!lim(y, 30, 200) || y! >= x!)) return setState(() => e = const Fail('Паст босим 30–200 ва юқоридан кичик бўлсин', 'v2'));
    a.update(() {
      if (m.type == 'bp') m.v2 = y!.roundToDouble();
      m.v = m.type == 'bp' || m.type == 'hr' ? x!.roundToDouble() : r1(x!);
      if (m.type == 'weight' && identical(a.last('weight'), m)) a.profile.w = m.v;
    });
    Navigator.pop(context);
    toast('Ўлчов янгиланди');
  }

  void _del() {
    final i = a.metrics.indexOf(m);
    if (i < 0) return;
    a.update(() => a.metrics.removeAt(i));
    Navigator.pop(context);
    toast('Ўлчов ўчирилди', () => a.update(() => a.metrics.insert(i.clamp(0, a.metrics.length), m)));
  }

  @override
  Widget build(BuildContext context) {
    final s = a.stat(m);
    void ch() => setState(() => e = null);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 13,
      children: [
        if (m.type == 'hr') const Tx('Баҳо берилмайди') else ...[Align(alignment: Alignment.centerLeft, child: StChip(s.status)), Tx(s.msg)],
        Tx('${ddot(m.d)} • ${m.tm}', st: ts(16, cMut)),
        if (m.type == 'bp')
          Row(
            spacing: 12,
            children: [
              Expanded(child: Fld('Юқори', v, num: true, bad: e?.f == 'v', on: ch)),
              Expanded(child: Fld('Паст', v2, num: true, bad: e?.f == 'v2', on: ch)),
            ],
          )
        else
          Fld('Қийматни тузатиш', v, num: true, bad: e != null, on: ch),
        if (e != null) Err(e!.m),
        Btn('Ўзгаришни сақлаш', on: _save),
        Btn('Ўлчовни ўчириш', k: 's', i: 'trash', on: _del),
      ],
    );
  }
}
