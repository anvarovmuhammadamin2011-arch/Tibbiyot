import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';

import '../engine.dart';
import '../i18n.dart';
import '../state.dart';
import '../ui.dart';
import 'entry.dart';
import 'health.dart';

/// Глюкоза баҳоси ўлчов вақтига боғлиқ, шунинг учун ҳисоботда ёзилади.
String _ctx(Metric m) => m.ctx == null ? '' : L(ctxName[m.ctx]!).toLowerCase();

/// Юрак уришига баҳо ёзилмайди.
String _status(AppState a, Metric m) => m.type == 'hr' ? '—' : L(stn[a.stat(m).status]!);

String reportText(AppState a, int n) {
  final l = ['${L('Саломатлик ҳисоботи')} • ${a.profile.name} • ${ddot(a.today)}'];
  for (final k in ['glucose', 'bp', 'weight']) {
    final m = a.within(k, n);
    if (m.isEmpty) continue;
    l.addAll(['', '${L(metricName[k]!)}, ${L(units[k]!)}:', ...m.skip(m.length > 30 ? m.length - 30 : 0).map((x) => '${ddot(x.d)} ${x.tm}  ${x.text}  ${[_ctx(x), _status(a, x)].where((v) => v.isNotEmpty).join(' • ')}')]);
  }
  return [...l, '', L(disc)].join('\n');
}

Future<Uint8List> reportPdf(AppState a, int n, ByteData regular, ByteData bold) async {
  final t0 = dayNo(a.today), p = a.profile, line = PdfColor.fromHex('#DFE8E2'), green = PdfColor.fromHex('#176B4B');
  final rows = a.metrics.where((m) => t0 - dayNo(m.d) < n).toList()..sort((x, y) => x.key != y.key ? y.key.compareTo(x.key) : y.id - x.id);
  final title = L('Саломатлик ҳисоботи');
  final doc = pw.Document(
    title: title,
    theme: pw.ThemeData.withFont(base: pw.Font.ttf(regular), bold: pw.Font.ttf(bold)),
  );
  doc.addPage(
    pw.MultiPage(
      pageFormat: PdfPageFormat.a4,
      margin: const pw.EdgeInsets.all(36),
      footer: (c) => pw.Align(alignment: pw.Alignment.centerRight, child: pw.Text('${c.pageNumber} / ${c.pagesCount}', style: const pw.TextStyle(fontSize: 9))),
      build: (_) => [
        pw.Text(title, style: pw.TextStyle(fontSize: 20, fontWeight: pw.FontWeight.bold, color: green)),
        pw.SizedBox(height: 6),
        pw.Text([p.name, if (p.year != null) '${p.year}', L('Охирги $n кун'), ddot(a.today)].where((x) => x.isNotEmpty).join(' • '), style: const pw.TextStyle(fontSize: 11)),
        pw.SizedBox(height: 14),
        if (rows.isEmpty)
          pw.Text(L('Ҳали ўлчов йўқ'))
        else
          pw.TableHelper.fromTextArray(
            headers: [L('Сана'), L('Кўрсаткич'), L('Натижа'), L('Ҳолат')],
            data: [
              for (final m in rows) ['${ddot(m.d)} ${m.tm}', [L(m.type == 'hr' ? 'Юрак уриши' : metricName[m.type]!), _ctx(m)].where((v) => v.isNotEmpty).join(', '), '${m.text} ${L(m.unit)}', _status(a, m)],
            ],
            border: pw.TableBorder(horizontalInside: pw.BorderSide(color: line)),
            headerStyle: pw.TextStyle(fontSize: 10, fontWeight: pw.FontWeight.bold, color: green),
            cellStyle: const pw.TextStyle(fontSize: 10),
            headerAlignment: pw.Alignment.centerLeft,
            cellAlignment: pw.Alignment.centerLeft,
          ),
        pw.SizedBox(height: 16),
        pw.Text(L(disc), style: const pw.TextStyle(fontSize: 9)),
      ],
    ),
  );
  return doc.save();
}

class ReportScreen extends StatelessWidget {
  const ReportScreen({super.key});
  static String _short(String name) {
    final a = name.trim().split(RegExp(r'\s+'));
    return a.length > 1 ? '${a[0]} ${a[1][0]}.' : a[0];
  }

  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), n = a.reportPeriod;
    String c(String t) => '${a.within(t, n).length} ўлчов';
    Future<void> pdf() async {
      try {
        final f = await Future.wait([rootBundle.load('assets/fonts/roboto-regular.ttf'), rootBundle.load('assets/fonts/roboto-bold.ttf')]);
        final b = await reportPdf(a, n, f[0], f[1]);
        if (!context.mounted) return;
        await sheet<void>(
          context,
          'Ҳисобот тайёр',
          (_) => [
            Btn('Чоп этиш / PDF сақлаш', i: 'doc', on: () => Printing.layoutPdf(onLayout: (_) async => b, name: 'hisobot-${a.today}.pdf')),
            Btn('PDF юбориш', k: 's', i: 'share', on: () => Printing.sharePdf(bytes: b, filename: 'hisobot-${a.today}.pdf')),
          ],
        );
      } catch (e) {
        debugPrint('PDF: ${e.runtimeType}');
        toast('PDF тайёрлаб бўлмади');
      }
    }

    return Pg(
      'report',
      t: 'Шифокор учун ҳисобот',
      children: [
        Tx('Давр', st: ts(14.5, cLbl, bold)),
        Pick(const [(7, '7 кун'), (30, '30 кун'), (90, '90 кун')], n, (k) {
          a.reportPeriod = k;
          a.refresh();
        }, white: true),
        Bx([
          Row(
            spacing: 10,
            children: [
              const Ic('doc', s: 24),
              Expanded(child: Tx('Саломатлик ҳисоботи', st: ts(18, cInk, bold))),
            ],
          ),
          const SizedBox(height: 9),
          Tx(_short(a.profile.name), raw: true, st: ts(14.5, cMut)),
          const Divider(color: cLine, height: 20),
          Kv('Глюкоза', c('glucose')),
          Kv('Қон босими', c('bp')),
          Kv('Вазн', c('weight')),
          Kv('Аломатлар', '${a.surveys} сўровнома'),
        ]),
        Btn('PDF тайёрлаш', i: 'doc', on: pdf),
        Btn('Матн қилиб юбориш', k: 's', i: 'share', on: () => SharePlus.instance.share(ShareParams(text: reportText(a, n)))),
      ],
    );
  }
}
