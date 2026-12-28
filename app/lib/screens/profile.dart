import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../i18n.dart' as i18n;
import '../nav.dart';
import '../state.dart';
import '../ui.dart';
import 'entry.dart';
import 'health.dart';
import 'survey.dart';

const langs = [('cy', 'Ўзбекча', 'Кирилл алифбоси'), ('la', 'O‘zbekcha', 'Lotin alifbosi'), ('ru', 'Русский', 'Русский язык')];

/// Рақам терилган ҳолда очилади, қўнғироқни фойдаланувчи ўзи бошлайди.
Future<void> dial(String p) async {
  final n = p.length <= 4 ? p : '+${p.replaceAll(RegExp(r'\D'), '')}';
  var ok = false;
  try {
    ok = await launchUrl(Uri(scheme: 'tel', path: n));
  } catch (_) {}
  if (!ok) toast('Қўнғироқ иловаси очилмади');
}

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});
  @override
  Widget build(BuildContext context) => Pg(
    'welcome',
    children: [
      Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(color: cDark, borderRadius: BorderRadius.circular(20)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 50, height: 50, alignment: Alignment.center, //
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
              child: const Ic('heart', s: 27, c: cDark),
            ),
            const SizedBox(height: 18),
            Tx('Соғлом ҳаёт 30+', st: ts(33, Colors.white, bold, 1.16)),
            const SizedBox(height: 6),
            Tx('Саломатлик сари бирга', st: ts(15, const Color(0xFFDDF0B0))),
          ],
        ),
      ),
      Tx('Ҳар куни ўзингизга ғамхўрлик қилинг', st: ts(27, cInk, bold, 1.18)),
      Tx('Сув, ҳаракат, овқатланиш ва саломатлик кўрсаткичларини бир жойда кузатинг.', st: ts(16.5, cMut)),
      Rw(langs.firstWhere((l) => l.$1 == i18n.lang).$2, raw: true, i: 'globe', s: 'Асосий интерфейс', go: 'language'),
      const Btn('Бошлаш', go: 'disclaimer'),
      Tx('Маълумотлар шу телефонда сақланади', center: true, st: ts(13, cMut)),
    ],
  );
}

class LanguageScreen extends StatelessWidget {
  const LanguageScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>();
    return Pg(
      'language',
      t: 'Тилни танланг',
      s: 'Интерфейс тилини кейин ҳам ўзгартириш мумкин.',
      children: [
        for (final (k, t, s) in langs) Rw('$t • $s', raw: true, i: 'globe', ok: i18n.lang == k, on: () => a.update(() => i18n.lang = k)),
        Btn('Давом этиш', on: () => context.backFrom('language')),
      ],
    );
  }
}

class DisclaimerScreen extends StatelessWidget {
  const DisclaimerScreen({super.key});
  @override
  Widget build(BuildContext context) => Pg(
    'disclaimer',
    t: 'Муҳим маълумот',
    children: [
      Bx([
        const Align(alignment: Alignment.centerLeft, child: IBox('shield')),
        const SizedBox(height: 16),
        Tx('Тиббий огоҳлантириш', st: ts(21, cInk, bold)),
        const SizedBox(height: 8),
        Tx(disc, st: ts(16, cLbl, FontWeight.w400, 1.42)),
      ], pad: 17),
      const Info('Махфийлик', 'Маълумотлар фақат шу телефонда сақланади, серверга юборилмайди.', i: 'lock'),
      const Info('Шошилинч ҳолат', 'Оғир ёки тўсатдан бошланган аломатларда иловадаги баҳони кутманг.', k: 'w', i: 'alert'),
      const Btn('Тушундим ва розиман', go: 'setup'),
      Btn('Орқага', k: 's', on: () => context.backFrom('disclaimer')),
    ],
  );
}

class SetupScreen extends StatefulWidget {
  const SetupScreen({super.key});
  @override
  State<SetupScreen> createState() => _SetupState();
}

class _SetupState extends State<SetupScreen> {
  late final AppState a = context.read<AppState>();
  late final p = a.profile;
  late final n = TextEditingController(text: p.name), y = TextEditingController(text: p.year?.toString() ?? ''), r = TextEditingController(text: p.region), m = TextEditingController(text: p.mahalla);
  late String sex = p.sex;
  Fail? e;

  @override
  void dispose() {
    for (final c in [n, y, r, m]) {
      c.dispose();
    }
    super.dispose();
  }

  void _save() {
    final yr = int.tryParse(y.text.trim()) ?? 0, now = a.clock().year;
    final f = n.text.trim().length < 2
        ? const Fail('Исмингизни киритинг', 'n')
        : yr <= 1905 || yr > now
        ? const Fail('Туғилган йил нотўғри', 'y')
        : now - yr < 30
        ? const Fail('Илова 30 ёш ва ундан катталар учун', 'y')
        : null;
    if (f != null) return setState(() => e = f);
    a.update(() {
      p
        ..name = n.text.trim()
        ..year = yr
        ..sex = sex
        ..region = r.text.trim()
        ..mahalla = m.text.trim();
      if (p.male) p.preg = false;
    });
    if (!a.onboard) return context.to('bodysetup');
    toast('Профиль сақланди');
    context.backFrom('setup');
  }

  @override
  Widget build(BuildContext context) {
    void ch() => setState(() => e = null);
    return Pg(
      'setup',
      t: 'Шахсий маълумотлар',
      s: a.onboard ? null : 'Фақат керакли маълумотлар • 1/2',
      children: [
        Fld('Исм ва фамилия', n, bad: e?.f == 'n', on: ch),
        Fld('Туғилган йил', y, num: true, max: 4, bad: e?.f == 'y', on: ch),
        Tx('Жинс', st: ts(14.5, cLbl, bold)),
        Pick(const [('Аёл', 'Аёл'), ('Эркак', 'Эркак')], sex, (v) => setState(() => sex = v), seg: true),
        Fld('Вилоят / туман', r),
        Fld('Маҳалла', m),
        if (e != null) Err(e!.m),
        const Info('Сизнинг назоратингизда', 'Маълумотлар фақат шу телефонда сақланади, серверга юборилмайди.'),
        Btn(a.onboard ? 'Сақлаш' : 'Кейинги қадам', on: _save),
      ],
    );
  }
}

class BodySetupScreen extends StatelessWidget {
  const BodySetupScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), p = a.profile;
    void done() {
      final first = !a.onboard;
      a.update(() => a.onboard = true);
      if (first) return context.to('health');
      toast('Маълумот янгиланди');
      context.backFrom('bodysetup');
    }

    return Pg(
      'bodysetup',
      t: 'Тана кўрсаткичлари',
      s: a.onboard ? null : 'Ихтиёрий маълумотлар • 2/2',
      children: [
        BodyForm(
          save: a.onboard ? 'Сақлаш' : 'Профилни якунлаш',
          done: done,
          after: [
            askRow(context, a, 'diab', 'users'),
            askRow(context, a, 'fbp', 'heart'),
            if (!p.male)
              Rw(
                'Ҳомиладорлик',
                i: 'heart',
                s: 'Ёқилса, вазн ва бел баҳоланмайди',
                toggle: p.preg,
                on: () {
                  a.update(() => p.preg = !p.preg);
                  if (p.preg) toast('Шифокорингиз тавсиясига амал қилинг');
                },
              ),
            const Info('Ихтиёрий', 'Билмасангиз, кейинчалик киритинг. Натижалар ташхис эмас.'),
          ],
        ),
        if (!a.onboard) Btn('Ҳозирча ўтказиб юбориш', k: 's', on: done),
      ],
    );
  }
}

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), p = a.profile;
    return Pg(
      'profile',
      t: 'Профиль',
      children: [
        Rw(p.name, raw: true, i: 'user', s: p.year == null ? 'Шахсий маълумотлар' : '${a.clock().year - p.year!} ёш • Шахсий кабинет', go: 'setup'),
        const Rw('Тана кўрсаткичлари', i: 'scale', s: 'Бўй, вазн, бел айланаси', go: 'bodysetup'),
        const Rw('Тиббий ҳужжатлар', i: 'doc', s: 'Саломатлик паспорти', go: 'passport'),
        const Rw('Соат ва Health Connect', i: 'watch', s: 'Пульс, қадам ва уйқу ўзи ўқилади', go: 'watch'),
        Rw('${i18n.L('Тил')} • ${langs.firstWhere((l) => l.$1 == i18n.lang).$2}', raw: true, i: 'globe', go: 'language'),
        const Rw('Тезкор ёрдам', i: 'phone', s: 'Поликлиника ва 103', go: 'emergency'),
      ],
    );
  }
}

class EmergencyScreen extends StatelessWidget {
  const EmergencyScreen({super.key});
  @override
  Widget build(BuildContext context) => Pg(
    'emergency',
    t: 'Шошилинч ёрдам',
    children: [
      Container(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 22),
        decoration: BoxDecoration(color: cRedBg, borderRadius: BorderRadius.circular(14)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Ic('phone', s: 40, c: Color(0xFF8D2530)),
            const SizedBox(height: 14),
            Tx('103', raw: true, st: ts(44, const Color(0xFF8D2530), bold, 1.1)),
            Tx('Тез тиббий ёрдам', st: ts(20, const Color(0xFF8D2530), bold)),
            const SizedBox(height: 9),
            Tx('Шошилинч ҳолатда', st: ts(14.5, const Color(0xFF8D2530))),
          ],
        ),
      ),
      Btn('103 га қўнғироқ', k: 'd', i: 'phone', on: () => dial('103')),
      const Info('Рақам терилган ҳолда очилади', 'Қўнғироқни телефонда ўзингиз бошлайсиз.', k: 'w', i: 'phone'),
      const Rw('Оилавий поликлиника', i: 'heart', s: 'Шошилинч бўлмаган мурожаат', go: 'clinic'),
    ],
  );
}

class ClinicScreen extends StatelessWidget {
  const ClinicScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), t = a.clinicPhone, has = t.isNotEmpty;
    return Pg(
      'clinic',
      t: 'Поликлиника',
      children: [
        Bx([
          Row(
            spacing: 13,
            children: [
              const Ic('heart', s: 32),
              Expanded(child: Tx(a.clinicName, st: ts(19, cInk, bold))),
            ],
          ),
          const SizedBox(height: 16),
          Tx('Поликлиникангиз рақамини бир марта киритиб қўйинг.', st: ts(16, cLbl)),
          const SizedBox(height: 12),
          Tx(has ? t : 'Рақам киритилмаган', st: ts(15, has ? cP : cWarn, bold)),
        ], pad: 18),
        if (has) Btn('Қўнғироқ қилиш', i: 'phone', on: () => dial(t)),
        Btn(has ? 'Рақамни ўзгартириш' : 'Поликлиника рақамини қўшиш', k: has ? 's' : 'p', i: has ? 'edit' : 'plus', go: 'clinicedit'),
        const Btn('Шошилинч алоқа', k: 's', i: 'phone', go: 'emergency'),
      ],
    );
  }
}

class ClinicEditScreen extends StatefulWidget {
  const ClinicEditScreen({super.key});
  @override
  State<ClinicEditScreen> createState() => _ClinicEditState();
}

class _ClinicEditState extends State<ClinicEditScreen> {
  late final AppState a = context.read<AppState>();
  late final n = TextEditingController(text: i18n.L(a.clinicName)), t = TextEditingController(text: a.clinicPhone);
  Fail? e;

  @override
  void dispose() {
    n.dispose();
    t.dispose();
    super.dispose();
  }

  void _save() {
    final f = n.text.trim().isEmpty
        ? const Fail('Поликлиника номини киритинг', 'n')
        : t.text.replaceAll(RegExp(r'\D'), '').length != 12
        ? const Fail('Рақамни тўлиқ киритинг: +998 74 123 45 67', 't')
        : null;
    if (f != null) return setState(() => e = f);
    a.update(() {
      a.clinicName = n.text.trim();
      a.clinicPhone = t.text.trim();
    });
    context.backFrom('clinicedit');
    toast('Сақланди');
  }

  @override
  Widget build(BuildContext context) => Pg(
    'clinicedit',
    t: 'Поликлиника алоқаси',
    children: [
      Fld('Поликлиника номи', n, bad: e?.f == 'n', on: () => setState(() => e = null)),
      Fld('Тасдиқланган телефон', t, phone: true, ph: '+998 __ ___ __ __', max: 19, bad: e?.f == 't', on: () => setState(() => e = null)),
      if (e != null) Err(e!.m),
      Btn('Сақлаш', on: _save),
    ],
  );
}

/// Ҳали кўчирилмаган бўлим.
class SoonScreen extends StatelessWidget {
  const SoonScreen(this.id, this.t, {super.key});
  final String id, t;
  @override
  Widget build(BuildContext context) => Pg(id, t: t, children: const [Info('Бўлим кўчириляпти', 'Бу бўлим янги иловага ҳали кўчирилмаган. Ҳозирча эски иловадан фойдаланинг.', i: 'clock'), Btn('Саломатлик харитаси', go: 'health')]);
}
