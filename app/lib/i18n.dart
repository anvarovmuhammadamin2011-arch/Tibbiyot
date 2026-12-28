/// Уч тил: матн кодда кирилл ўзбекча, экранга чиқишда [L] ўгиради.
/// maket/src/core.js даги lat()/ru() нинг айнан нусхаси, test/i18n_test.dart солиштиради.
library;

Map<String, String> ruMap = {};
String lang = 'cy';

/// Русчаси топилмаган матнлар (тестлар текширади).
final miss = <String>{};

const _lm = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', //
  'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'x', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh', //
  'ъ': '’', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ё': 'yo', 'ў': 'o‘', 'қ': 'q', 'ғ': 'g‘', 'ҳ': 'h', 'ы': 'i', 'ц': 'ts',
};
final _vowel = RegExp('[аеёиоуўэюяъь]'), _letter = RegExp('[а-яёўқғҳ]');
String _cap(String s) => s.isEmpty ? s : s[0].toUpperCase() + s.substring(1);
String _low(String s) => s.isEmpty ? s : s[0].toLowerCase() + s.substring(1);

String lat(String s) {
  final o = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    final c = s[i], l = c.toLowerCase();
    String? r;
    if (l == 'е') {
      final p = i > 0 ? s[i - 1].toLowerCase() : ' ';
      r = _vowel.hasMatch(p) || !_letter.hasMatch(p) ? 'ye' : 'e';
    } else {
      r = _lm[l];
    }
    if (r == null) {
      o.write(c);
      continue;
    }
    if (c != l) {
      final nx = i + 1 < s.length ? s[i + 1] : '';
      r = nx.isNotEmpty && nx != nx.toLowerCase() ? r.toUpperCase() : _cap(r);
    }
    o.write(r);
  }
  return o.toString();
}

final _num = RegExp(r'\d+(?:[.,:/ \u00a0]\d+)*'), _cyr = RegExp('[а-яёўқғҳ]', caseSensitive: false);
final _end = RegExp(r'[.:!?…]+$'), _sp = RegExp(r'\s+');
final _pl = RegExp(r'(\d[\d \u00a0]*(?:[.,]\d+)?)([^\d{]*)\{([^|}]*)\|([^|}]*)\|([^}]*)\}');
const _seps = [' • ', ' · ', ', ', ' — ', ': ', ' / ', '. '];

String _plural(String s) => s.replaceAllMapped(_pl, (m) {
  final v = m[1]!.trim(), x = int.parse(v.replaceAll(RegExp(r'\D'), ''));
  final f = RegExp('[.,]').hasMatch(v)
      ? m[4]!
      : x % 10 == 1 && x % 100 != 11
      ? m[3]!
      : x % 10 > 1 && x % 10 < 5 && (x % 100 < 12 || x % 100 > 14)
      ? m[4]!
      : m[5]!;
  return m[1]! + m[2]! + f;
});

String? _find(String k) {
  if (ruMap.containsKey(k)) return ruMap[k];
  final l = _low(k), u = _cap(k);
  if (l != k && ruMap.containsKey(l)) return _cap(ruMap[l]!);
  if (u != k && ruMap.containsKey(u)) return _low(ruMap[u]!);
  return null;
}

String _part(String s) {
  if (!_cyr.hasMatch(s)) return s;
  var r = _find(s);
  if (r != null) return r;
  final ns = _num.allMatches(s).map((m) => m[0]!).toList();
  if (ns.isNotEmpty) {
    r = _find(s.replaceAll(_num, '#'));
    if (r != null) {
      var i = 0;
      return _plural(r.replaceAllMapped('#', (_) => i < ns.length ? ns[i++] : ''));
    }
  }
  final e = _end.firstMatch(s);
  if (e != null && s.length > e[0]!.length) {
    final c = s.substring(0, s.length - e[0]!.length);
    if (_find(c) != null || _find(c.replaceAll(_num, '#')) != null) return _part(c) + e[0]!;
  }
  for (final p in _seps) {
    if (s.contains(p)) return s.split(p).map((x) => x.isEmpty ? x : _part(x)).join(p);
  }
  miss.add(s);
  return s;
}

String ru(String s) {
  final t = s.trim();
  if (t.isEmpty) return s;
  final a = s.indexOf(t);
  return s.substring(0, a) + _part(t.replaceAll(_sp, ' ')) + s.substring(a + t.length);
}

/// Жорий тилга ўгириш. Фойдаланувчи ёзган матн (исм, ҳужжат номи) бундан ўтмайди.
// ignore: non_constant_identifier_names
String L(String s) => switch (lang) {
  'la' => lat(s),
  'ru' => ru(s),
  _ => s,
};
