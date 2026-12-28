import 'package:material_ui/material_ui.dart';
import 'package:path_parsing/path_parsing.dart';

import 'engine.dart';
import 'i18n.dart';
import 'icons.g.dart';
import 'nav.dart';

/* ---- ранглар: maket/src/style.css ---- */
const cP = Color(0xFF176B4B), cDark = Color(0xFF0E4B35), cSoft = Color(0xFFE1F2E8), cBg = Color(0xFFF5F7F2), cInk = Color(0xFF17362D);
const cMut = Color(0xFF587065), cLine = Color(0xFFDFE8E2), cWarn = Color(0xFF895309), cWarnBg = Color(0xFFFFF0D2), cRed = Color(0xFFA32C36);
const cRedBg = Color(0xFFFCE6E8), cBlue = Color(0xFF255D82), cTrack = Color(0xFFDDE6E1), cLbl = Color(0xFF476157);
const lampColor = {'green': Color(0xFF1FA863), 'yellow': Color(0xFFF2A900), 'red': Color(0xFFE3263A), 'gray': Color(0xFF8B9A92)};

const stn = {'green': 'Меъёр', 'yellow': 'Эътибор', 'red': 'Хавф сигнали', 'gray': 'Маълумот етарли эмас'};
const sti = {'green': 'check', 'yellow': 'alert', 'red': 'alert', 'gray': 'shield'};

TextStyle ts(double size, [Color c = cInk, FontWeight w = FontWeight.w400, double? h]) => TextStyle(fontSize: size, color: c, fontWeight: w, height: h);
const bold = FontWeight.w700;

ThemeData theme() {
  OutlineInputBorder b(Color c, [double w = 1]) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(12),
    borderSide: BorderSide(color: c, width: w),
  );
  return ThemeData(
    fontFamily: 'Roboto',
    colorScheme: ColorScheme.fromSeed(seedColor: cP, primary: cP, surface: cBg, error: cRed),
    scaffoldBackgroundColor: cBg,
    inputDecorationTheme: InputDecorationTheme(
      filled: true, fillColor: Colors.white, contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15), //
      enabledBorder: b(cLine), focusedBorder: b(cP, 2), errorBorder: b(cRed), focusedErrorBorder: b(cRed, 2), hintStyle: ts(17, cMut),
    ),
  );
}

/* ---- иконка ---- */
class _Proxy extends PathProxy {
  final p = Path();
  @override
  void close() => p.close();
  @override
  void cubicTo(double a, double b, double c, double d, double e, double f) => p.cubicTo(a, b, c, d, e, f);
  @override
  void lineTo(double x, double y) => p.lineTo(x, y);
  @override
  void moveTo(double x, double y) => p.moveTo(x, y);
}

final _paths = <String, Path>{};

class Ic extends StatelessWidget {
  const Ic(this.n, {super.key, this.s = 22, this.c = cP});
  final String n;
  final double s;
  final Color c;
  @override
  Widget build(BuildContext context) => CustomPaint(size: Size.square(s), painter: _IcP(n, c));
}

class _IcP extends CustomPainter {
  _IcP(this.n, this.c);
  final String n;
  final Color c;
  @override
  void paint(Canvas canvas, Size size) {
    final p = _paths.putIfAbsent(n, () {
      final x = _Proxy();
      writeSvgPathDataToPath(iconPaths[n]!, x);
      return x.p;
    });
    canvas.scale(size.width / 24);
    canvas.drawPath(p, Paint()..color = c..style = PaintingStyle.stroke..strokeWidth = 1.8..strokeCap = StrokeCap.round..strokeJoin = StrokeJoin.round);
  }

  @override
  bool shouldRepaint(_IcP o) => o.n != n || o.c != c;
}

/* ---- матн ---- */
class Tx extends StatelessWidget {
  const Tx(this.s, {super.key, this.st, this.center = false, this.raw = false});
  final String s;
  final TextStyle? st;
  final bool center, raw;
  @override
  Widget build(BuildContext context) => Text(raw ? s : L(s), style: st ?? ts(16), textAlign: center ? TextAlign.center : null);
}

/* ---- саҳифа ---- */
class Pg extends StatelessWidget {
  const Pg(this.id, {super.key, this.t, this.s, this.r, required this.children});
  final String id;
  final String? t, s;

  /// Ўнг тугма: (иконка, манзил, изоҳ).
  final (String, String, String)? r;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final (tab, parent) = screens[id]!;
    final root = isRoot(id);
    final page = Scaffold(
      body: SafeArea(
        bottom: tab == null,
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 640),
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 14,
                children: [
                  if (t != null)
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        ConstrainedBox(
                          constraints: const BoxConstraints(minHeight: 44),
                          child: Row(
                            children: [
                              if (!root && parent != null) IcBtn('back', 'Орқага', () => context.backFrom(id), c: cInk),
                              Expanded(
                                child: Semantics(header: true, child: Tx(t!, st: ts(24, cInk, bold, 1.15))),
                              ),
                              if (r != null) IcBtn(r!.$1, r!.$3, () => context.to(r!.$2)),
                            ],
                          ),
                        ),
                        if (s != null && s!.isNotEmpty) Tx(s!, st: ts(14.5, cMut)),
                      ],
                    ),
                  ...children,
                ],
              ),
            ),
          ),
        ),
      ),
      bottomNavigationBar: tab == null ? null : _Tabs(tab),
    );
    // бошқа таблардан «орқага» аввал Саломатликка, ундан кейин иловадан чиқаради
    return PopScope(
      canPop: !root || id == 'health',
      onPopInvokedWithResult: (did, _) {
        if (!did) context.to('health');
      },
      child: page,
    );
  }
}

class _Tabs extends StatelessWidget {
  const _Tabs(this.tab);
  final String tab;
  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: cLine))),
    child: SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(2, 7, 2, 5),
        child: Row(
          children: [
            for (final (i, id, name) in tabs)
              Expanded(
                child: Semantics(
                  button: true,
                  selected: id == tab,
                  child: InkWell(
                    onTap: () => context.to(id),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      spacing: 3,
                      children: [
                        Container(
                          width: 50, height: 31, alignment: Alignment.center, //
                          decoration: BoxDecoration(color: id == tab ? cSoft : null, borderRadius: BorderRadius.circular(12)),
                          child: Ic(i, c: id == tab ? cP : cLbl),
                        ),
                        FittedBox(child: Tx(name, st: ts(12, id == tab ? cP : cLbl, id == tab ? bold : FontWeight.w400))),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    ),
  );
}

class IcBtn extends StatelessWidget {
  const IcBtn(this.i, this.label, this.onTap, {super.key, this.c = cP});
  final String i, label;
  final VoidCallback onTap;
  final Color c;
  @override
  Widget build(BuildContext context) => IconButton(onPressed: onTap, tooltip: L(label), constraints: const BoxConstraints(minWidth: 44, minHeight: 44), icon: Ic(i, c: c));
}

/* ---- компонентлар ---- */
class Bx extends StatelessWidget {
  const Bx(this.children, {super.key, this.pad = 14, this.center = false});
  final List<Widget> children;
  final double pad;
  final bool center;
  @override
  Widget build(BuildContext context) => Container(
    padding: EdgeInsets.all(pad),
    decoration: BoxDecoration(
      color: Colors.white, border: Border.all(color: cLine), borderRadius: BorderRadius.circular(16), //
    ),
    child: Column(crossAxisAlignment: center ? CrossAxisAlignment.center : CrossAxisAlignment.stretch, children: children),
  );
}

class IBox extends StatelessWidget {
  const IBox(this.i, {super.key, this.s = 46});
  final String i;
  final double s;
  @override
  Widget build(BuildContext context) => Container(
    width: s, height: s, alignment: Alignment.center, //
    decoration: BoxDecoration(color: cSoft, borderRadius: BorderRadius.circular(s > 40 ? 12 : 10)),
    child: Ic(i, s: s > 40 ? 24 : 19),
  );
}

class Rw extends StatelessWidget {
  const Rw(this.t, {super.key, this.s, this.i, this.go, this.on, this.ok = false, this.raw = false, this.toggle, this.end});
  final String t;
  final String? s, i, go;
  final VoidCallback? on;

  /// raw — фойдаланувчи ёзган матн, ўгирилмайди.
  final bool ok, raw;
  final bool? toggle;
  final Widget? end;
  @override
  Widget build(BuildContext context) => Semantics(
    button: toggle == null && end == null,
    toggled: toggle,
    child: Material(
      color: Colors.white,
      shape: RoundedRectangleBorder(
        side: const BorderSide(color: cLine),
        borderRadius: BorderRadius.circular(14),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: on ?? (go == null ? null : () => context.to(go!)),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 70),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
            child: Row(
              spacing: 12,
              children: [
                if (i != null) IBox(i!),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 2,
                    children: [
                      Tx(t, raw: raw, st: ts(16, cInk, bold, 1.25)),
                      if (s != null) Tx(s!, st: ts(13.5, cMut, FontWeight.w400, 1.3)),
                    ],
                  ),
                ),
                end ??
                    (toggle != null
                        ? ExcludeSemantics(
                            child: IgnorePointer(child: Switch(value: toggle!, onChanged: (_) {}, activeTrackColor: cP)),
                          )
                        : Ic(ok ? 'check' : 'next', s: 21, c: ok ? cP : cMut)),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

/// k: p — асосий, s — иккиламчи, f — юмшоқ, d — шошилинч.
class Btn extends StatelessWidget {
  const Btn(this.t, {super.key, this.k = 'p', this.i, this.go, this.on, this.busy = false});
  final String t, k;
  final String? i, go;
  final VoidCallback? on;
  final bool busy;
  @override
  Widget build(BuildContext context) {
    final fg = k == 's' ? cP : k == 'f' ? cDark : Colors.white;
    return Opacity(
      opacity: busy ? .5 : 1,
      child: Material(
        color: k == 's' ? Colors.white : k == 'f' ? cSoft : k == 'd' ? cRed : cP,
        shape: RoundedRectangleBorder(
          side: BorderSide(color: k == 's' ? cLine : Colors.transparent),
          borderRadius: BorderRadius.circular(14),
        ),
        clipBehavior: Clip.antiAlias,
        child: Semantics(
          button: true,
          enabled: !busy,
          child: InkWell(
            onTap: busy ? null : on ?? (go == null ? null : () => context.to(go!)),
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 54),
              child: Stack(
                alignment: Alignment.center,
                children: [
                  if (i != null) Positioned(left: 16, child: Ic(i!, s: 21, c: fg)),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 46, vertical: 8),
                    child: Tx(t, center: true, st: ts(16.5, fg, bold, 1.2)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class Info extends StatelessWidget {
  const Info(this.t, this.x, {super.key, this.k = '', this.i = 'shield'});
  final String t, x, k, i;
  @override
  Widget build(BuildContext context) {
    final fg = k == 'w' ? const Color(0xFF74460A) : k == 'r' ? const Color(0xFF8D2530) : cDark;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 14),
      decoration: BoxDecoration(color: k == 'w' ? cWarnBg : k == 'r' ? cRedBg : cSoft, borderRadius: BorderRadius.circular(14)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 5,
        children: [
          Row(
            spacing: 9,
            children: [
              Ic(i, s: 21, c: fg),
              Expanded(child: Tx(t, st: ts(15.5, fg, bold))),
            ],
          ),
          Tx(x, st: ts(14.5, fg, FontWeight.w400, 1.35)),
        ],
      ),
    );
  }
}

class Sec extends StatelessWidget {
  const Sec(this.t, {super.key, this.r, this.go});
  final String t;
  final String? r, go;
  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(
        child: Semantics(header: true, child: Tx(t, st: ts(19, cInk, bold))),
      ),
      if (r != null) TextButton(onPressed: () => context.to(go!), child: Tx(r!, st: ts(14, cP, bold))),
    ],
  );
}

class Fld extends StatelessWidget {
  const Fld(this.label, this.c, {super.key, this.num = false, this.max, this.ph, this.bad = false, this.on, this.phone = false});
  final String label;
  final TextEditingController c;
  final bool num, bad, phone;
  final int? max;
  final String? ph;
  final VoidCallback? on;
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 7,
    children: [
      Tx(label, st: ts(14.5, cLbl, bold)),
      Semantics(
        label: L(label),
        child: TextField(
          controller: c, maxLength: max, style: ts(17), onChanged: on == null ? null : (_) => on!(), //
          keyboardType: phone ? TextInputType.phone : num ? const TextInputType.numberWithOptions(decimal: true) : TextInputType.text,
          decoration: InputDecoration(counterText: '', hintText: ph == null ? null : L(ph!), error: bad ? const SizedBox.shrink() : null),
        ),
      ),
    ],
  );
}

class Err extends StatelessWidget {
  const Err(this.m, {super.key});
  final String? m;
  @override
  Widget build(BuildContext context) => m == null
      ? const SizedBox.shrink()
      : Semantics(
          liveRegion: true,
          child: Row(
            spacing: 6,
            children: [
              const Ic('alert', s: 18, c: cRed),
              Expanded(child: Tx(m!, st: ts(14, cRed, bold))),
            ],
          ),
        );
}

/// Битта танлов. seg — катта тугмалар, акс ҳолда юмалоқ чиплар.
class Pick<T> extends StatelessWidget {
  const Pick(this.items, this.v, this.on, {super.key, this.seg = false, this.white = false});
  final List<(T, String)> items;
  final T v;
  final void Function(T) on;
  final bool seg, white;
  @override
  Widget build(BuildContext context) => IntrinsicHeight(
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        for (final (k, t) in items)
          Expanded(
            flex: L(t).length > 6 ? 4 : 3,
            child: Semantics(
              button: true,
              selected: k == v,
              child: Material(
                color: k == v ? cSoft : seg || white ? Colors.white : const Color(0xFFF1F4EF),
                shape: RoundedRectangleBorder(
                  side: BorderSide(color: seg && k != v ? cLine : Colors.transparent),
                  borderRadius: BorderRadius.circular(seg ? 13 : 99),
                ),
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  onTap: () => on(k),
                  child: Container(
                    constraints: BoxConstraints(minHeight: seg ? 50 : 44),
                    alignment: Alignment.center,
                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Tx(t, center: true, st: ts(seg ? 15.5 : 14, k == v ? cDark : seg ? cP : cLbl, bold)),
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    ),
  );
}

class StChip extends StatelessWidget {
  const StChip(this.s, {super.key});
  final String s;
  @override
  Widget build(BuildContext context) {
    final (bg, fg) = switch (s) {
      'yellow' => (cWarnBg, cWarn),
      'red' => (cRedBg, cRed),
      'gray' => (const Color(0xFFE4EAE4), const Color(0xFF4A5F56)),
      _ => (cSoft, cDark),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(99)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 5,
        children: [
          Ic(sti[s]!, s: 14, c: fg),
          Flexible(child: Tx(stn[s]!, st: ts(13, fg, bold))),
        ],
      ),
    );
  }
}

/// Светофор: фақат мос чироқ ёнади.
class Lamps extends StatelessWidget {
  const Lamps(this.s, {super.key});
  final String s;
  static const _l = [('green', 'Меъёр'), ('yellow', 'Эътибор'), ('red', 'Хавф')];
  @override
  Widget build(BuildContext context) => Semantics(
    label: '${L('Ҳолат')}: ${L(_l.where((x) => x.$1 == s).firstOrNull?.$2 ?? stn['gray']!)}',
    excludeSemantics: true,
    child: Row(
      children: [
        for (final (c, t) in _l)
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 9,
              children: [
                Container(
                  width: 30,
                  height: 30,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: lampColor[c]!.withValues(alpha: c == s ? 1 : .2),
                    border: Border.all(color: c == s ? Colors.white : const Color(0x14000000), width: 2),
                    boxShadow: c == s ? [BoxShadow(color: lampColor[c]!.withValues(alpha: .6), blurRadius: 16, spreadRadius: 3)] : null,
                  ),
                ),
                Tx(t, st: ts(14, c == s ? cInk : const Color(0xFF6B8077), bold)),
              ],
            ),
          ),
      ],
    ),
  );
}

class Kv extends StatelessWidget {
  const Kv(this.a, this.b, {super.key});
  final String a, b;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 8),
    child: Wrap(
      alignment: WrapAlignment.spaceBetween,
      spacing: 12,
      children: [
        Tx(a, st: ts(15.5, cInk, bold)),
        Tx(b, st: ts(15.5, cMut)),
      ],
    ),
  );
}

class Bar extends StatelessWidget {
  const Bar(this.p, {super.key});
  final double p;
  @override
  Widget build(BuildContext context) => LinearProgressIndicator(value: p, minHeight: 6, color: cP, backgroundColor: cTrack, borderRadius: BorderRadius.circular(9));
}

class Lnk extends StatelessWidget {
  const Lnk(this.t, this.on, {super.key});
  final String t;
  final VoidCallback on;
  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.centerLeft,
    child: TextButton(
      style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(44, 44)),
      onPressed: on,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Flexible(child: Tx(t, st: ts(14, cP, bold))),
          const Ic('next', s: 15),
        ],
      ),
    ),
  );
}

/* ---- лист ва хабар ---- */
Future<T?> sheet<T>(BuildContext context, String t, List<Widget> Function(BuildContext) children, {bool raw = false}) => showModalBottomSheet<T>(
  context: context,
  isScrollControlled: true,
  useSafeArea: true,
  backgroundColor: cBg,
  shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
  builder: (c) => Padding(
    padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(c).bottom),
    child: SafeArea(
      top: false,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 22),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 13,
          children: [
            Row(
              children: [
                Expanded(child: Tx(t, raw: raw, st: ts(21, cInk, bold, 1.2))),
                IcBtn('x', 'Ёпиш', () => Navigator.pop(c), c: cInk),
              ],
            ),
            ...children(c),
          ],
        ),
      ),
    ),
  ),
);

final messenger = GlobalKey<ScaffoldMessengerState>();
void toast(String m, [VoidCallback? undo]) => messenger.currentState
  ?..hideCurrentSnackBar()
  ..showSnackBar(
    SnackBar(
      behavior: SnackBarBehavior.floating, backgroundColor: cInk, duration: const Duration(milliseconds: 3800), persist: false, //
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      content: Tx(m, st: ts(15, Colors.white)),
      action: undo == null ? null : SnackBarAction(label: L('Бекор қилиш'), textColor: const Color(0xFFDDF0B0), onPressed: undo),
    ),
  );

/* ---- чизиқли график ---- */
class Chart extends StatelessWidget {
  const Chart(this.ser, this.lo, this.hi, this.days, this.today, {super.key, this.h = 150, this.dec = 1});
  final List<(Color, List<(String, double)>)> ser;
  final double lo, hi, h;
  final int days, dec;
  final String today;
  @override
  Widget build(BuildContext context) => Semantics(
    label: '${L('График')}. ${[for (final (_, p) in ser) for (final (d, v) in p) '${L(dshort(d))}: ${trimNum(v)}'].join(', ')}',
    child: CustomPaint(size: Size(double.infinity, h), painter: _ChartP(this)),
  );
}

class _ChartP extends CustomPainter {
  _ChartP(this.c);
  final Chart c;
  @override
  void paint(Canvas canvas, Size z) {
    const l = 34.0, r = 8.0, t = 10.0, b = 24.0;
    final x0 = dayNo(c.today) - (c.days - 1);
    double x(String d) => l + (dayNo(d) - x0) / (c.days - 1) * (z.width - l - r);
    double y(double v) => t + (c.hi - v) / (c.hi - c.lo) * (z.height - t - b);
    void label(String s, Offset o, double ax) {
      final p = TextPainter(
        text: TextSpan(text: s, style: ts(11, cMut).copyWith(fontFamily: 'Roboto')),
        textDirection: TextDirection.ltr,
      )..layout();
      p.paint(canvas, Offset((o.dx - p.width * ax).clamp(0, z.width - p.width), o.dy));
    }

    for (var i = 0; i < 4; i++) {
      final v = c.hi - (c.hi - c.lo) * i / 3;
      canvas.drawLine(Offset(l, y(v)), Offset(z.width - r, y(v)), Paint()..color = cLine);
      label(trimNum(double.parse(v.toStringAsFixed(c.dec))), Offset(l - 6, y(v) - 7), 1);
    }
    final step = c.days <= 7 ? 1 : c.days <= 30 ? 7 : 22;
    for (var i = c.days - 1; i >= 0; i -= step) {
      final d = dshift(c.today, -i), n = '${int.parse(d.substring(8))}';
      label(c.days <= 7 ? n : '$n.${d.substring(5, 7)}', Offset(x(d), z.height - 15), .5);
    }
    for (final (col, p) in c.ser) {
      final o = [for (final (d, v) in p) Offset(x(d), y(v))];
      if (o.isEmpty) continue;
      canvas.drawPath(Path()..addPolygon(o, false), Paint()..color = col..style = PaintingStyle.stroke..strokeWidth = 2.2..strokeJoin = StrokeJoin.round);
      for (final q in o) {
        canvas.drawCircle(q, 4.1, Paint()..color = Colors.white);
        canvas.drawCircle(q, 3.4, Paint()..color = col);
      }
    }
  }

  @override
  bool shouldRepaint(_ChartP o) => true;
}
