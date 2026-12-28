import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';
import 'package:provider/provider.dart';

import '../engine.dart';
import '../nav.dart';
import '../state.dart';
import '../ui.dart';
import 'entry.dart';

/// Ҳужжат расмлари илованинг ёпиқ папкасида.
class DocStore {
  static Future<File> _f(int id) async {
    final d = Directory('${(await getApplicationSupportDirectory()).path}/docs');
    await d.create(recursive: true);
    return File('${d.path}/$id.jpg');
  }

  static Future<void> put(int id, Uint8List b) async => (await _f(id)).writeAsBytes(b, flush: true);
  static Future<Uint8List?> get(int id) async {
    final f = await _f(id);
    return await f.exists() ? f.readAsBytes() : null;
  }

  static Future<void> drop(int id) async {
    final f = await _f(id);
    if (await f.exists()) await f.delete();
  }
}

class PassportScreen extends StatelessWidget {
  const PassportScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>();
    return Pg(
      'passport',
      t: 'Саломатлик паспорти',
      r: const ('plus', 'documents', 'Ҳужжат қўшиш'),
      children: [
        Rw('Шифокор қабули', i: 'cal', s: 'Қабуллар тарихи', on: () => sheet(context, 'Шифокор қабули', (_) => const [_Visits()])),
        Rw('Тиббий ҳужжатлар', i: 'doc', s: a.docs.isEmpty ? 'Таҳлил ва расмлар' : '${a.docs.length} та ҳужжат', go: 'documents'),
        const Rw('Дори эслатмалари', i: 'pill', s: 'Шифокор белгилаган режа', go: 'meds'),
        const Rw('Ўлчовлар', i: 'chart', s: 'Глюкоза, босим, вазн', go: 'history'),
        const Rw('Шифокор учун ҳисобот', i: 'share', s: 'PDF ёки матн', go: 'report'),
      ],
    );
  }
}

class _Visits extends StatefulWidget {
  const _Visits();
  @override
  State<_Visits> createState() => _VisitsState();
}

class _VisitsState extends State<_Visits> {
  final c = TextEditingController();
  bool bad = false;

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 13,
      children: [
        if (a.visits.isEmpty) const Tx('Ҳали қабул қайд этилмаган.'),
        for (final (i, v) in a.visits.indexed) Rw(v, raw: true, i: 'cal', end: IcBtn('trash', 'Ўчириш', () => a.update(() => a.visits.removeAt(i)))),
        Fld('Янги қабул', c, ph: 'Масалан, 05.01.2027, терапевт', bad: bad, on: () => setState(() => bad = false)),
        if (bad) const Err('Сана ва шифокорни ёзинг'),
        Btn(
          'Қўшиш',
          i: 'plus',
          on: () {
            final v = c.text.trim();
            if (v.isEmpty) return setState(() => bad = true);
            a.update(() => a.visits.add(v));
            c.clear();
          },
        ),
      ],
    );
  }
}

class DocumentsScreen extends StatelessWidget {
  const DocumentsScreen({super.key});

  void _open(BuildContext context, AppState a, Map<String, dynamic> d) => sheet(
    context,
    d['n'],
    raw: true,
    (c) => [
      Tx(d['d'], st: ts(16, cMut)),
      FutureBuilder(
        future: DocStore.get(d['id']),
        builder: (_, s) => s.connectionState != ConnectionState.done
            ? const Center(child: CircularProgressIndicator(color: cP))
            : s.data == null
            ? const Tx('Расм топилмади')
            : ClipRRect(borderRadius: BorderRadius.circular(14), child: InteractiveViewer(child: Image.memory(s.data!))),
      ),
      Btn(
        'Ҳужжатни ўчириш',
        k: 's',
        i: 'trash',
        on: () => sheet(
          c,
          'Ҳужжатни ўчириш',
          (c2) => [
            Tx(d['n'], raw: true, st: ts(16, cInk, bold)),
            Btn(
              'Ўчириш',
              k: 'd',
              i: 'trash',
              on: () async {
                a.update(() => a.docs.remove(d));
                Navigator.pop(c2);
                Navigator.pop(c);
                toast('Ҳужжат ўчирилди');
                await DocStore.drop(d['id']);
              },
            ),
          ],
        ),
      ),
    ],
  );

  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>();
    return Pg(
      'documents',
      t: 'Тиббий ҳужжатлар',
      children: [
        if (a.docs.isEmpty)
          Bx([
            const Ic('doc', s: 48),
            const SizedBox(height: 14),
            Tx('Ҳали ҳужжат йўқ', center: true, st: ts(18.5, cInk, bold)),
            const SizedBox(height: 6),
            Tx('Таҳлил ёки рецептни суратга олиб сақланг.', center: true, st: ts(15, cMut)),
          ], pad: 26, center: true),
        for (final d in a.docs) Rw(d['n'], raw: true, i: 'doc', s: d['d'], on: () => _open(context, a, d)),
        const Btn('Ҳужжат қўшиш', i: 'plus', go: 'docreview'),
        const Info('Махфий ҳужжат', 'Расм фақат шу телефонда сақланади, ҳеч қаерга юборилмайди.'),
      ],
    );
  }
}

class DocReviewScreen extends StatefulWidget {
  const DocReviewScreen({super.key});
  @override
  State<DocReviewScreen> createState() => _DocReviewState();
}

class _DocReviewState extends State<DocReviewScreen> {
  late final AppState a = context.read<AppState>();
  final n = TextEditingController(), d = TextEditingController();
  Uint8List? img;
  Fail? e;
  bool busy = false;

  @override
  void initState() {
    super.initState();
    d.text = ddot(a.today);
    _lost();
  }

  // камера очиқ турганда Android иловани хотирадан чиқариши мумкин
  Future<void> _lost() async {
    if (defaultTargetPlatform != TargetPlatform.android) return;
    try {
      final r = await ImagePicker().retrieveLostData();
      if (r.file != null) await _use(r.file!);
    } catch (_) {}
  }

  @override
  void dispose() {
    n.dispose();
    d.dispose();
    super.dispose();
  }

  Future<void> _use(XFile f) async {
    final b = await f.readAsBytes();
    if (mounted) setState(() => img = b);
  }

  Future<void> _pick(ImageSource s) async {
    try {
      final f = await ImagePicker().pickImage(source: s, maxWidth: 1600, maxHeight: 1600, imageQuality: 82);
      if (f != null) await _use(f);
    } catch (_) {
      toast('Камера очилмади. Рухсатни текширинг ёки галереядан танланг');
    }
  }

  Future<void> _save() async {
    final name = n.text.trim(), w = parseDt(d.text, a.today);
    if (name.isEmpty) return setState(() => e = const Fail('Ҳужжат номини ёзинг', 'n'));
    if (w == null) return setState(() => e = const Fail('Сана нотўғри. Намуна: 23.12.2026', 'd'));
    setState(() => busy = true);
    try {
      final id = DateTime.now().millisecondsSinceEpoch;
      await DocStore.put(id, img!);
      a.update(() => a.docs.add({'id': id, 'n': name, 'd': ddot(w.d)}));
      if (mounted) context.backFrom('docreview');
      toast('Ҳужжат сақланди');
    } catch (x) {
      debugPrint('Ҳужжат: ${x.runtimeType}');
      if (mounted) setState(() => busy = false);
      toast('Сақлаб бўлмади. Телефонда жой борлигини текширинг');
    }
  }

  @override
  Widget build(BuildContext context) => Pg(
    'docreview',
    t: 'Ҳужжат қўшиш',
    children: [
      if (img == null) ...[
        Bx([
          const Ic('doc', s: 60),
          const SizedBox(height: 12),
          Tx('Ҳужжатни суратга олинг ёки галереядан танланг', center: true, st: ts(14.5, cMut)),
        ], pad: 30, center: true),
        Btn('Суратга олиш', i: 'cam', on: () => _pick(ImageSource.camera)),
        Btn('Галереядан танлаш', k: 's', on: () => _pick(ImageSource.gallery)),
      ] else ...[
        ClipRRect(
          borderRadius: BorderRadius.circular(14),
          child: Image.memory(img!, height: 300, width: double.infinity, fit: BoxFit.cover),
        ),
        Fld('Ҳужжат номи', n, ph: 'Масалан, қон таҳлили', bad: e?.f == 'n', on: () => setState(() => e = null)),
        Fld('Сана', d, bad: e?.f == 'd', on: () => setState(() => e = null)),
        if (e != null) Err(e!.m),
        Btn('Сақлаш', busy: busy, on: _save),
        Btn('Бошқа расм', k: 's', on: () => setState(() => img = null)),
      ],
    ],
  );
}
