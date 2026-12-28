/// Ҳисоб-китоб: maket/src/core.js даги қоидалар двигатели.
/// Чегаралар фақат assets/medical_rules.json дан, кодда рақам йўқ.
library;

class Eval {
  const Eval(this.status, this.msg, [this.urgent = false]);
  final String status, msg;
  final bool urgent;
}

class Rules {
  Rules(this._j);
  final Map<String, dynamic> _j;

  String msg(String k) => _j['messages'][k] as String;
  Eval get none => Eval('gray', msg('insufficient_data'));

  static bool _op(String op, double a, double b) => switch (op) {
    'lt' => a < b,
    'gt' => a > b,
    'gte' => a >= b,
    'lte' => a <= b,
    _ => throw ArgumentError('Номаълум амал: $op'),
  };

  Eval metric(String metric, String? ctx, double primary, [double secondary = double.nan]) {
    final v = {'primary': primary, 'secondary': secondary};
    for (final b in _j['metrics'][metric]['contexts'][ctx ?? 'default'] as List) {
      final any = b['any'] as List?;
      if (any == null || any.any((c) => _op(c['op'], v[c['field']]!, double.parse(c['value'])))) {
        return Eval(b['status'], msg(b['message']), b['urgent'] == true);
      }
    }
    return none;
  }

  Eval bmi(double? h, double? w, {bool preg = false}) => !((h ?? 0) > 0 && (w ?? 0) > 0)
      ? none
      : preg
      ? Eval('gray', msg('pregnancy'))
      : metric('bmi', null, bmiVal(h!, w!));

  Eval waist(double? v, {required bool male, bool preg = false}) => !((v ?? 0) > 0)
      ? none
      : preg
      ? Eval('gray', msg('pregnancy'))
      : metric('waist', male ? 'male' : 'female', v!);

  /// [symptoms] — 5 та аломат жавоби, қийматлар: 'Ҳа' | 'Йўқ' | 'Баъзида' | 'Билмайман'.
  String survey(List<String> symptoms, {required String diab, required String fbp, int? age, double? bmi, bool preg = false}) {
    final r = _j['survey'];
    if ([...symptoms, diab, fbp].where((x) => x == 'Билмайман').length >= r['unknown_limit']) return 'gray';
    var s = symptoms.where((x) => x == 'Ҳа').length * (r['symptom_points'] as int);
    if (age != null && age >= r['age']['from']) s += r['age']['points'] as int;
    if (bmi != null && !preg) {
      for (final b in r['bmi'] as List) {
        if (bmi >= double.parse(b['from'])) {
          s += b['points'] as int;
          break;
        }
      }
    }
    if (diab == 'Ҳа') s += r['family_diabetes_points'] as int;
    if (fbp == 'Ҳа') s += r['family_hypertension_points'] as int;
    return s >= r['red_from']
        ? 'red'
        : s >= r['yellow_from']
        ? 'yellow'
        : 'green';
  }
}

double bmiVal(double h, double w) => w / ((h / 100) * (h / 100));

/// Уйқу давомийлиги, дақиқа (ярим тундан ўтса ҳам).
int sleepMin(String bed, String wake) {
  int m(String t) => int.parse(t.substring(0, 2)) * 60 + int.parse(t.substring(3, 5));
  final d = m(wake) - m(bed);
  return d <= 0 ? d + 1440 : d;
}

/* ---- сана: 'yyyy-MM-dd' ---- */
String iso(DateTime d) => '${d.year.toString().padLeft(4, '0')}-${_pad(d.month)}-${_pad(d.day)}';
String hm(DateTime d) => '${_pad(d.hour)}:${_pad(d.minute)}';
String _pad(int n) => n.toString().padLeft(2, '0');
int dayNo(String d) => DateTime.parse('${d}T00:00:00Z').millisecondsSinceEpoch ~/ Duration.millisecondsPerDay;
String dshift(String d, int n) => iso(DateTime.parse('${d}T00:00:00Z').add(Duration(days: n)));
String ddot(String d) => '${d.substring(8)}.${d.substring(5, 7)}.${d.substring(0, 4)}';
const _mon = ['янв.', 'фев.', 'мар.', 'апр.', 'май', 'июн.', 'июл.', 'авг.', 'сен.', 'окт.', 'ноя.', 'дек.'];
String dshort(String d) => '${int.parse(d.substring(8))} ${_mon[int.parse(d.substring(5, 7)) - 1]}';

/// «7,4» ёки «7.4» → сон, бошқаси null.
double? nval(String s) => RegExp(r'^\s*\d+([.,]\d+)?\s*$').hasMatch(s) ? double.parse(s.trim().replaceAll(',', '.')) : null;

/// «23.12.2026 • 08:20» → (кун, вақт). Келажакдаги ёки йўқ сана null.
({String d, String tm})? parseDt(String s, String today) {
  final m = RegExp(r'^(\d\d)\.(\d\d)\.(\d{4})(?:\D+(\d\d):(\d\d))?$').firstMatch(s.trim());
  if (m == null) return null;
  if (m[4] != null && (int.parse(m[4]!) > 23 || int.parse(m[5]!) > 59)) return null;
  final d = '${m[3]}-${m[2]}-${m[1]}', t = DateTime.tryParse('${d}T00:00:00Z');
  if (t == null || iso(t) != d || d.compareTo(today) > 0) return null;
  return (d: d, tm: m[4] == null ? '07:40' : '${m[4]}:${m[5]}');
}

/// Минглар орасига бўш жой: 12 345
String numS(int n) => n.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+$)'), (_) => ' ');
String trimNum(double v) => v == v.roundToDouble() ? v.toInt().toString() : v.toString();
