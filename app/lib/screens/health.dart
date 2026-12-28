import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../engine.dart';
import '../link.dart';
import '../nav.dart';
import '../state.dart';
import '../ui.dart';
import 'entry.dart';

const disc = 'Ушбу илова тиббий ташхис қўймайди ва шифокор рецепти ўрнини босмайди. У соғлом турмуш тарзига риоя қилиш ва кўрсаткичларни кузатиб бориш учун ёрдамчи воситадир.';
const metricIcon = {'glucose': 'glu', 'bp': 'bp', 'weight': 'scale', 'waist': 'scale', 'hr': 'pulse'};
const metricName = {'glucose': 'Глюкоза', 'bp': 'Қон босими', 'weight': 'Вазн', 'waist': 'Бел айланаси'};

class Empty extends StatelessWidget {
  const Empty(this.t, {super.key});
  final String t;
  @override
  Widget build(BuildContext context) => Bx([Tx(t, center: true, st: ts(16, cMut))], pad: 28);
}

class MRow extends StatelessWidget {
  const MRow(this.m, {super.key});
  final Metric m;
  @override
  Widget build(BuildContext context) {
    final st = m.type == 'hr' ? '' : ' • ${stn[context.read<AppState>().stat(m).status]}', w = m.day != null;
    final s = '${dshort(m.d)} • ${m.tm}${m.ctx == null ? '' : ' • ${ctxName[m.ctx]!.toLowerCase()}'}$st';
    // соатдан ўқилгани қўлда ўзгартирилмайди: кейинги ўқишда барибир қайтади
    return Rw('${m.text} ${m.unit}', i: w ? 'watch' : metricIcon[m.type], s: w ? 'Соатдан • ${dshort(m.d)} ${m.tm}' : s, end: w ? const SizedBox.shrink() : null, on: w ? null : () => metricSheet(context, m));
  }
}

class HealthScreen extends StatelessWidget {
  const HealthScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), p = a.profile, o = a.overall;
    final g = a.last('glucose'), b = a.last('bp'), w = a.last('weight'), h = a.last('hr'), hw = p.h != null && p.w != null;
    final alarm = o.s == 'red' || o.s == 'yellow';
    void why() {
      final x = o.l.first;
      if (x.m == null) return context.to('bmi');
      a.lastSaved = x.m;
      context.to(x.e.status == 'red' ? 'redalert' : 'result');
    }

    Widget m(String i, String t, String v, String u, String go, String st) => Expanded(
      child: _Tile(i, t, v, u, go, st),
    );
    return Pg(
      'health',
      t: 'Саломатлик харитаси',
      s: 'Натижалар тарихини кузатинг',
      r: const ('doc', 'report', 'Ҳисобот'),
      children: [
        Bx([
          Lamps(o.s),
          const SizedBox(height: 13),
          Tx(
            switch (o.s) {
              'red' => 'Хавф аниқланди: ${o.l.map((x) => x.n).join(', ')}',
              'yellow' => 'Эътибор беринг: ${o.l.map((x) => x.n).join(', ')}',
              'green' => 'Ҳамма кўрсаткич меъёрда',
              _ => a.rules.msg('insufficient_data'),
            },
            st: ts(15, cInk, bold, 1.35),
          ),
          if (alarm) Lnk('Нима қилиш керак?', why),
          Lnk('Тиббий огоҳлантиришни ўқиш', () => context.to('healthdisclaimer')),
        ]),
        IntrinsicHeight(
          child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 12, children: [m('glu', 'Глюкоза', g?.text ?? '—', 'ммоль/л', 'glucose', a.stat(g).status), m('bp', 'Қон босими', b?.text ?? '—', 'мм сим. уст.', 'bp', a.stat(b).status)]),
        ),
        IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 12,
            children: [m('scale', 'ТВИ', hw ? bmiVal(p.h!, p.w!).toStringAsFixed(1) : '—', 'кг/м²', 'bmi', a.evalBmi(p.h, p.w).status), m('scale', 'Вазн', w?.text ?? '—', 'кг', 'weight', a.stat(w).status)],
          ),
        ),
        Rw('Юрак уриши', i: 'pulse', s: h == null ? 'Соат ёки пульсометрдан киритинг' : 'Охирги: ${h.text} зарба/дақ', go: 'hr'),
        Rw('Соат ва Health Connect', i: 'watch', s: a.watchOn ? 'Уланган' : 'Пульс, қадам ва уйқу ўзи ўқилади', go: 'watch'),
        const Rw('Аломатлар сўрови', i: 'heart', s: 'Аппаратсиз саволнома', go: 'symptoms'),
        const Rw('Саломатлик тарихи', i: 'doc', s: 'Таҳлиллар ва ҳужжатлар', go: 'passport'),
        const Rw('Кунлик режа', i: 'cal', s: 'Натижангизга мос 7 кун', go: 'plan'),
        const Rw('Касалликлар', i: 'search', s: 'Белгилари, текшириш, одатлар', go: 'diseases'),
        const Rw('Шифокорга саволлар', i: 'edit', s: 'Қабулга тайёрланинг', go: 'docsheet'),
        const Btn('Кўрсаткич қўшиш', i: 'plus', go: 'measure'),
      ],
    );
  }
}

class _Tile extends StatelessWidget {
  const _Tile(this.i, this.t, this.v, this.u, this.go, this.st);
  final String i, t, v, u, go, st;
  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    child: Material(
      color: Colors.white,
      shape: RoundedRectangleBorder(
        side: const BorderSide(color: cLine),
        borderRadius: BorderRadius.circular(16),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.to(go),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                spacing: 9,
                children: [
                  IBox(i, s: 34),
                  Expanded(child: Tx(t, st: ts(14, cLbl, bold, 1.15))),
                ],
              ),
              const SizedBox(height: 7),
              FittedBox(child: Tx(v, raw: true, st: ts(25, cInk, bold, 1.15))),
              const SizedBox(height: 2),
              Row(
                spacing: 6,
                children: [
                  Container(
                    width: 9, height: 9, //
                    decoration: BoxDecoration(shape: BoxShape.circle, color: lampColor[st], boxShadow: st == 'gray' ? null : [BoxShadow(color: lampColor[st]!.withValues(alpha: .6), blurRadius: 6, spreadRadius: 1)]),
                  ),
                  Expanded(child: Tx('${st == 'gray' ? '—' : stn[st]} · $u', st: ts(13, cMut))),
                ],
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class MeasureScreen extends StatelessWidget {
  const MeasureScreen({super.key});
  @override
  Widget build(BuildContext context) => const Pg(
    'measure',
    t: 'Янги кўрсаткич',
    s: 'Ўлчаган натижангизни киритинг.',
    children: [
      Rw('Глюкоза', i: 'glu', s: 'Глюкометр натижаси', go: 'glucoseentry'),
      Rw('Қон босими', i: 'bp', s: 'Систолик / диастолик', go: 'bpentry'),
      Rw('Юрак уриши', i: 'pulse', s: 'Соат ёки пульсометр', go: 'hrentry'),
      Rw('Вазн', i: 'scale', s: 'Тана вазни (кг)', go: 'weightentry'),
      Rw('Бел айланаси', i: 'scale', s: 'Сантиметрда', go: 'bmi'),
      Info('Эҳтиёт бўлинг', 'Тахминан эмас, ўлчов қурилмасидан олинган рақамни киритинг.'),
    ],
  );
}

class GlucoseScreen extends StatelessWidget {
  const GlucoseScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), g = a.last('glucose'), n = a.glucosePeriod, p = a.daily('glucose', n);
    var lo = 0.0, hi = 1.0;
    if (p.isNotEmpty) {
      lo = p.map((x) => x.$2).reduce((x, y) => x < y ? x : y).floorToDouble();
      hi = p.map((x) => x.$2).reduce((x, y) => x > y ? x : y).ceilToDouble();
      if (lo == hi) hi++;
    }
    return Pg(
      'glucose',
      t: 'Глюкоза',
      s: g == null ? null : 'Охирги ўлчов • ${dshort(g.d)}',
      r: const ('plus', 'glucoseentry', 'Ўлчов қўшиш'),
      children: [
        if (g == null)
          Empty(a.rules.msg('insufficient_data'))
        else ...[
          Bx([
            Tx(ctxName[g.ctx]!, st: ts(14.5, cLbl, bold)),
            Wrap(
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 26,
              children: [
                Tx(g.text, st: ts(40, cInk, bold, 1.2)),
                Tx('ммоль/л', st: ts(16, cMut)),
              ],
            ),
            const SizedBox(height: 12),
            Lamps(a.stat(g).status),
          ]),
          const Sec('Ўзгариш тарихи'),
          Bx([
            Pick(const [(7, '7 кун'), (30, '30 кун'), (90, '90 кун')], n, (k) {
              a.glucosePeriod = k;
              a.refresh();
            }),
            const SizedBox(height: 12),
            p.isEmpty ? Tx('Ҳали ўлчов йўқ', st: ts(14.5, cMut)) : Chart([(cP, p)], lo, hi, n, a.today),
          ]),
          const Sec('Охирги ўлчовлар', r: 'Барчаси', go: 'history'),
          MRow(g),
        ],
        const Btn('Ўлчов қўшиш', i: 'plus', go: 'glucoseentry'),
      ],
    );
  }
}

class ResultScreen extends StatelessWidget {
  const ResultScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), m = a.lastSaved ?? a.last('glucose');
    if (m == null) {
      return Pg('result', t: 'Натижа сақланди', children: [Empty(a.rules.msg('insufficient_data')), const Btn('Кўрсаткич қўшиш', i: 'plus', go: 'measure')]);
    }
    final e = a.stat(m), k = const {'yellow': 'w', 'red': 'r'}[e.status] ?? '';
    return Pg(
      'result',
      t: 'Натижа сақланди',
      children: [
        _Big(k, sti[e.status]!, '${m.text} ${m.unit}', [
          Tx('${metricName[m.type]}${m.ctx == null ? '' : ' • ${ctxName[m.ctx]!.toLowerCase()}'}', st: ts(15, _Big.fg(k))),
          Tx(e.msg, st: ts(16, _Big.fg(k), bold)),
        ]),
        Bx([Lamps(e.status)]),
        const Info('Натижа ташхис эмас', 'Чегаралар ҳозирча қоралама, улар шифокор тасдиғидан кейин кучга киради. Шубҳа бўлса, шифокорга мурожаат қилинг.'),
        Rw('Графикни кўриш', i: 'chart', s: 'Ўлчов натижаси тарихда', go: m.type == 'waist' ? 'bmi' : m.type),
        const Btn('Саломатлик харитаси', go: 'health'),
      ],
    );
  }
}

class _Big extends StatelessWidget {
  const _Big(this.k, this.i, this.t, this.children);
  final String k, i, t;
  final List<Widget> children;
  static Color fg(String k) => k == 'w' ? const Color(0xFF74460A) : k == 'r' ? const Color(0xFF8D2530) : cDark;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 20),
    decoration: BoxDecoration(color: k == 'w' ? cWarnBg : k == 'r' ? cRedBg : cSoft, borderRadius: BorderRadius.circular(14)),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 9,
      children: [
        Ic(i, s: 36, c: fg(k)),
        Tx(t, st: ts(26, fg(k), bold, 1.2)),
        ...children,
      ],
    ),
  );
}

class RedAlertScreen extends StatelessWidget {
  const RedAlertScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), m = a.lastSaved, e = m == null ? null : a.stat(m);
    const x = Btn('103 — шошилинч алоқа', k: 'd', i: 'phone', go: 'emergency'), y = Btn('Поликлиника билан алоқа', i: 'phone', go: 'clinic');
    return Pg(
      'redalert',
      t: 'Эътибор талаб этилади',
      children: [
        _Big('r', 'alert', 'Қизил сигнал', [
          if (m != null) Tx('${m.text} ${m.unit}', st: ts(17, _Big.fg('r'), bold)),
          Tx(e?.status == 'red' ? e!.msg : 'Тиббий кўрсаткични шифокор билан муҳокама қилинг.', st: ts(16, _Big.fg('r'))),
        ]),
        const Bx([Lamps('red')]),
        const Info('Ташхис эмас', 'Илова дори-дармон буюрмайди. Шошилинч аломатларда тез ёрдамга мурожаат қилинг.', k: 'w', i: 'alert'),
        if (e?.urgent ?? false) ...const [x, y] else ...const [y, x],
      ],
    );
  }
}

class BpScreen extends StatelessWidget {
  const BpScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), b = a.last('bp');
    const add = Btn('Қон босимини киритиш', i: 'plus', go: 'bpentry');
    final h = a.daily('bp', 7), l = a.daily('bp', 7, (m) => m.v2), v = [...h, ...l].map((x) => x.$2).toList()..sort();
    return Pg(
      'bp',
      t: 'Қон босими',
      s: 'Юқори ва паст босим',
      r: const ('plus', 'bpentry', 'Қўшиш'),
      children: [
        if (b != null) ...[
          Bx([
            Tx('Охирги натижа', st: ts(14.5, cLbl, bold)),
            Tx('${trimNum(b.v)} / ${trimNum(b.v2!)}', st: ts(40, cInk, bold, 1.2)),
            Tx('мм сим. уст. • ${dshort(b.d)} ${b.tm}${b.p == null ? '' : ' • пульс ${b.p}'}', st: ts(14, cMut)),
            const SizedBox(height: 10),
            Lamps(a.stat(b).status),
          ]),
          const Sec('7 кунлик график'),
          Bx([
            Wrap(
              spacing: 24,
              children: [for (final (c, t) in const [(cP, 'Юқори'), (cBlue, 'Паст')]) _Leg(c, t)], //
            ),
            const SizedBox(height: 8),
            v.isEmpty ? const Tx('Ҳали ўлчов йўқ') : Chart([(cP, h), (cBlue, l)], ((v.first - 1) / 20).floor() * 20, ((v.last + 1) / 20).ceil() * 20, 7, a.today, dec: 0),
          ]),
          Rw(
            'Ўлчов тарихи',
            i: 'clock',
            s: '${dshort(b.d)} • ${b.text}',
            on: () {
              a.historyFilter = 'bp';
              context.to('history');
            },
          ),
        ],
        add,
      ],
    );
  }
}

class _Leg extends StatelessWidget {
  const _Leg(this.c, this.t);
  final Color c;
  final String t;
  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    spacing: 7,
    children: [
      Container(width: 9, height: 9, decoration: BoxDecoration(shape: BoxShape.circle, color: c)),
      Tx(t, st: ts(14, cMut)),
    ],
  );
}

/// Бўй, вазн, бел: ТВИ экрани ва танишув 2/2 битта форма.
class BodyForm extends StatefulWidget {
  const BodyForm({super.key, required this.save, this.card = false, this.after = const [], required this.done});
  final String save;
  final bool card;
  final List<Widget> after;
  final VoidCallback done;
  @override
  State<BodyForm> createState() => _BodyFormState();
}

class _BodyFormState extends State<BodyForm> {
  late final AppState a = context.read<AppState>();
  static String _t(double? v) => v == null ? '' : trimNum(v);
  late final h = TextEditingController(text: _t(a.profile.h)), w = TextEditingController(text: _t(a.profile.w)), wa = TextEditingController(text: _t(a.profile.waist));
  Fail? e;

  @override
  void dispose() {
    h.dispose();
    w.dispose();
    wa.dispose();
    super.dispose();
  }

  void _save() {
    final x = nval(h.text), y = nval(w.text), z = wa.text.trim().isEmpty ? null : nval(wa.text) ?? -1, p = a.profile;
    final f = !lim(x, 120, 220)
        ? const Fail('Бўй 120–220 см оралиғида бўлсин', 'h')
        : !lim(y, 30, 250)
        ? const Fail('Вазн 30–250 кг оралиғида бўлсин', 'w')
        : z != null && !lim(z, 40, 200)
        ? const Fail('Бел айланаси 40–200 см оралиғида бўлсин', 'waist')
        : null;
    if (f != null) return setState(() => e = f);
    a.update(() {
      if (y != p.w) a.add('weight', y!, d: a.today, tm: a.now);
      if (z != null && z != p.waist) a.add('waist', z, d: a.today, tm: a.now);
      p
        ..h = x
        ..w = y
        ..waist = z;
    });
    FocusScope.of(context).unfocus();
    widget.done();
  }

  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), x = nval(h.text), y = nval(w.text), z = nval(wa.text), ok = (x ?? 0) > 0 && (y ?? 0) > 0, b = a.evalBmi(x, y), q = a.evalWaist(z);
    void ch() => setState(() => e = null);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 14,
      children: [
        if (widget.card)
          Bx([
            Tx('ТВИ (ИМТ)', st: ts(14.5, cLbl, bold)),
            Tx(ok ? bmiVal(x!, y!).toStringAsFixed(1) : '—', st: ts(40, cInk, bold, 1.2)),
            Tx('кг/м² · Тахминий кўрсаткич', st: ts(14, cMut)),
            const SizedBox(height: 9),
            if (ok) ...[Lamps(b.status), const SizedBox(height: 9), Tx(b.msg, st: ts(15))],
            if (z != null && z > 0) ...[
              const Divider(color: cLine, height: 19),
              Wrap(spacing: 9, runSpacing: 6, crossAxisAlignment: WrapCrossAlignment.center, children: [StChip(q.status), Tx(q.msg, st: ts(15))]),
            ],
          ]),
        Row(
          spacing: 12,
          children: [
            Expanded(child: Fld('Бўй (см)', h, num: true, bad: e?.f == 'h', on: ch)),
            Expanded(child: Fld('Вазн (кг)', w, num: true, bad: e?.f == 'w', on: ch)),
          ],
        ),
        Fld('Бел айланаси (см)', wa, num: true, bad: e?.f == 'waist', on: ch),
        if (e != null) Err(e!.m),
        ...widget.after,
        Btn(widget.save, on: _save),
      ],
    );
  }
}

class BmiScreen extends StatelessWidget {
  const BmiScreen({super.key});
  @override
  Widget build(BuildContext context) => Pg(
    'bmi',
    t: 'Тана вазни индекси',
    children: [
      BodyForm(
        card: true,
        save: 'Маълумотни янгилаш',
        done: () => toast('Маълумот янгиланди'),
        after: const [Info('Бир кўрсаткич, холос', 'ТВИ соғлиқ ҳолатини тўлиқ тавсифламайди. Шахсий мақсадни шифокор билан белгилаш мумкин.')],
      ),
    ],
  );
}

class _LastCard extends StatelessWidget {
  const _LastCard(this.i, this.t, this.v, this.s, {this.x});
  final String i, t, v, s;
  final String? x;
  @override
  Widget build(BuildContext context) => Bx([
    Row(
      spacing: 9,
      children: [
        IBox(i, s: 34),
        Expanded(child: Tx(t, st: ts(14, cLbl, bold))),
      ],
    ),
    const SizedBox(height: 7),
    Tx(v, st: ts(25, cInk, bold, 1.15)),
    Tx(s, st: ts(13, cMut)),
    if (x != null) Tx(x!, st: ts(13, cMut)),
  ]);
}

(double, double) _range(List<(String, double)> p, double pad) {
  final v = p.map((x) => x.$2).toList()..sort();
  return v.isEmpty ? (0, 1) : v.first == v.last ? (v.first - pad, v.last + pad) : (v.first, v.last);
}

class WeightScreen extends StatelessWidget {
  const WeightScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), w = a.last('weight'), p = a.daily('weight', 7);
    final (lo, hi) = _range(p, .5);
    return Pg(
      'weight',
      t: 'Вазн тарихи',
      children: [
        if (w != null) ...[
          _LastCard('scale', 'Охирги вазн', w.text, 'кг • ${dshort(w.d)}'),
          const Sec('Ўзгаришлар'),
          Bx([p.isEmpty ? const Tx('Ҳали ўлчов йўқ') : Chart([(cP, p)], lo, hi, 7, a.today, h: 185, dec: hi - lo > 6 ? 0 : 1)]),
          const Info('Шахсий кузатув', 'Кунлик ўзгаришлар табиий. Илованинг мақсади кузатув, рақобат эмас.'),
        ],
        const Btn('Вазн қўшиш', i: 'plus', go: 'weightentry'),
      ],
    );
  }
}

/// Юрак уриши: светофор баҳоси берилмайди (текширилган чегара йўқ).
class HrScreen extends StatelessWidget {
  const HrScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), l = a.of('hr'), h = l.lastOrNull, live = context.watch<BleLink>().bpm;
    final p = a.daily('hr', 7, (m) => m.day?.avg.toDouble() ?? m.v), w = h?.day;
    final (lo, hi) = _range(p, 5);
    return Pg(
      'hr',
      t: 'Юрак уриши',
      s: 'Соат ёки пульсометрдан',
      r: const ('plus', 'hrentry', 'Қўшиш'),
      children: [
        if (live != null) Bx([Tx('Ҳозир соатдан', st: ts(14.5, cP, bold)), Tx('$live', raw: true, st: ts(34, cInk, bold, 1.2)), Tx('зарба/дақ', st: ts(14.5, cMut))]),
        if (h == null)
          const Empty('Ҳали юрак уриши киритилмаган. Соат ёки пульсометр кўрсаткичини қўлда ёзинг.')
        else ...[
          _LastCard(
            w == null ? 'pulse' : 'watch',
            'Охирги ўлчов',
            h.text,
            '${w == null ? '' : 'Соатдан • '}зарба/дақ • ${dshort(h.d)} ${h.tm}',
            x: w != null && h.d == a.today ? 'Бугун: ${w.min}–${w.max}, ўртача ${w.avg}' : null, //
          ),
          const Sec('Ўзгаришлар'),
          Bx([p.isEmpty ? const Tx('Ҳали ўлчов йўқ') : Chart([(cP, p)], lo, hi, 7, a.today, h: 185, dec: 0)]),
          if (l.any((m) => m.day != null)) const Info('График кунлик ўртачани кўрсатади', 'Соатдан ўқилган кунларда нуқта кунлик ўртача қиймат, қўлда киритилганда охирги ўлчов.', i: 'chart'),
          const Info('Баҳо берилмайди', 'Бу қиймат фақат қайд этилади. Юрак уриши меъёри ёшга, ҳолатга ва дориларга боғлиқ — натижани шифокор билан муҳокама қилинг.'),
          const Sec('Охирги ўлчовлар'),
          for (final m in l.reversed.take(5)) MRow(m),
        ],
        Rw('Соат ва Health Connect', i: 'watch', s: a.watchOn ? 'Уланган' : 'Пульс, қадам ва уйқу ўзи ўқилади', go: 'watch'),
        const Btn('Юрак уришини киритиш', i: 'plus', go: 'hrentry'),
      ],
    );
  }
}

class HistoryScreen extends StatelessWidget {
  const HistoryScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), f = a.historyFilter, t0 = dayNo(a.today);
    final l = a.metrics.where((m) => (f == 'all' ? m.type != 'hr' : m.type == f) && t0 - dayNo(m.d) < 30).toList()..sort((x, y) => x.key != y.key ? y.key.compareTo(x.key) : y.id - x.id);
    return Pg(
      'history',
      t: 'Ўлчовлар тарихи',
      s: 'Охирги 30 кун',
      children: [
        Pick(const [('all', 'Барчаси'), ('glucose', 'Глюкоза'), ('bp', 'Босим'), ('weight', 'Вазн')], f, (k) {
          a.historyFilter = k;
          a.refresh();
        }, white: true),
        if (l.isEmpty) const Empty('Ҳали ўлчов йўқ') else for (final m in l) MRow(m),
        const Btn('PDF ҳисобот', k: 's', i: 'doc', go: 'report'),
      ],
    );
  }
}

class HealthDisclaimerScreen extends StatelessWidget {
  const HealthDisclaimerScreen({super.key});
  @override
  Widget build(BuildContext context) => Pg(
    'healthdisclaimer',
    t: 'Тиббий огоҳлантириш',
    children: [
      Bx([
        const Align(alignment: Alignment.centerLeft, child: IBox('shield')),
        const SizedBox(height: 18),
        Tx('Саломатликни кузатиш', st: ts(21, cInk, bold)),
        const SizedBox(height: 10),
        Tx(disc, st: ts(16, cLbl, FontWeight.w400, 1.45)),
      ], pad: 17),
      const Info('Шошилинч ҳолат', 'Оғир аломатларда иловадаги баҳони кутманг. Шошилинч хизматга мурожаат қилинг.', k: 'w', i: 'alert'),
      Btn('Тушундим', on: () => context.backFrom('healthdisclaimer')),
    ],
  );
}
