import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../nav.dart';
import '../state.dart';
import '../ui.dart';

/// Битта саволга жавоб листи: diab, fbp (профиль) ёки sleepy (сўров).
Rw askRow(BuildContext context, AppState a, String k, String i) {
  final q = const {'diab': 'Ота-онада диабет', 'fbp': 'Ота-онада қон босими', 'sleepy': 'Овқатдан кейин уйқучанлик'}[k]!, p = a.profile;
  final v = k == 'diab' ? p.diab : k == 'fbp' ? p.fbp : a.sym['sleepy']!;
  return Rw(
    q,
    i: i,
    s: v,
    on: () => sheet(
      context,
      q,
      (c) => [
        for (final x in ['Ҳа', 'Йўқ', if (k == 'sleepy') 'Баъзида', unknown])
          Rw(
            x,
            ok: x == v,
            on: () {
              a.update(() => k == 'diab' ? p.diab = x : k == 'fbp' ? p.fbp = x : a.sym['sleepy'] = x);
              Navigator.pop(c);
            },
          ),
      ],
    ),
  );
}

class SymptomsScreen extends StatelessWidget {
  const SymptomsScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>();
    return Pg(
      'symptoms',
      t: 'Ҳафталик саволнома',
      s: 'Ташхис эмас • 1/2',
      children: [
        const Bar(.5),
        for (final (k, t) in const [('dry', 'Оғиз қуриши'), ('thirst', 'Тез чанқаш'), ('tired', 'Тез чарчаш'), ('head', 'Бош оғриғи')])
          Bx([
            Tx(t, st: ts(16, cInk, bold)),
            const SizedBox(height: 10),
            Pick(const [('Ҳа', 'Ҳа'), ('Йўқ', 'Йўқ'), (unknown, unknown)], a.sym[k]!, (v) => a.update(() => a.sym[k] = v)),
          ]),
        const Btn('Кейинги саволлар', go: 'symptoms2'),
      ],
    );
  }
}

class Symptoms2Screen extends StatelessWidget {
  const Symptoms2Screen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>();
    return Pg(
      'symptoms2',
      t: 'Оилавий тарих',
      s: 'Саволнома • 2/2',
      children: [
        const Bar(1),
        askRow(context, a, 'diab', 'users'),
        askRow(context, a, 'fbp', 'heart'),
        askRow(context, a, 'sleepy', 'moon'),
        const Info('Жавоблар ихтиёрий', 'Хавфни баҳолашда клиник тасдиқланган саволнома керак. Илова касалликни аниқламайди.'),
        Btn(
          'Хулосани кўриш',
          on: () {
            a.update(() => a.surveys++);
            context.swap('symptomresult');
          },
        ),
      ],
    );
  }
}

class SymptomResultScreen extends StatelessWidget {
  const SymptomResultScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final a = context.watch<AppState>(), s = a.surveyStatus;
    return Pg(
      'symptomresult',
      t: 'Саволнома хулосаси',
      children: [
        const Info('Жавоблар сақланди', 'Аломатлар турли сабабларга эга бўлиши мумкин. Натижани шифокор билан муҳокама қилинг.'),
        Bx([
          Align(alignment: Alignment.centerLeft, child: StChip(s)),
          const SizedBox(height: 9),
          Tx(a.rules.msg(s == 'green' ? 'survey_green' : s == 'gray' ? 'insufficient_data' : 'survey_next_step'), st: ts(16, cInk, bold)),
        ]),
        const Rw('Поликлиника алоқаси', i: 'phone', s: 'Қабул имкониятлари', go: 'clinic'),
        const Rw('Саломатлик ҳисоботи', i: 'doc', s: 'Шифокорга кўрсатиш', go: 'report'),
        const Btn('Саломатлик харитаси', go: 'health'),
      ],
    );
  }
}
