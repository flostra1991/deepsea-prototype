autowatch = 1;
inlets = 1;
outlets = 2;

// outlet 0: normalized value 0..1
// outlet 1: bang/value mirror for UI integrations

var value = 0.12;
var thickness = 6;
var handleRadius = 14;

var startAngle = Math.PI * 0.88;
var endAngle = Math.PI * 0.12;

var trackColor = [1.0, 1.0, 1.0, 0.75];
var fillColor = [0.88, 0.92, 0.96, 0.18];
var handleColor = [0.73, 0.76, 0.79, 1.0];
var glowColor = [1.0, 1.0, 1.0, 0.28];

function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
}

function set(v) {
    value = clamp(v, 0, 1);
    refresh();
}

function msg_float(v) {
    set(v);
    notify();
}

function list() {
    if (arguments.length > 0) {
        msg_float(arguments[0]);
    }
}

function notify() {
    outlet(0, value);
    outlet(1, value);
}

function angleForValue(v) {
    return startAngle + (endAngle - startAngle) * clamp(v, 0, 1);
}

function valueForPoint(x, y) {
    var w = box.rect[2] - box.rect[0];
    var h = box.rect[3] - box.rect[1];
    var cx = w * 0.5;
    var cy = h * 0.95;
    var dx = x - cx;
    var dy = y - cy;
    var a = Math.atan2(dy, dx);

    if (a < 0) {
        a += Math.PI * 2;
    }

    var s = startAngle;
    var e = endAngle;

    if (e < s) {
        e += Math.PI * 2;
        if (a < s) {
            a += Math.PI * 2;
        }
    }

    return clamp((a - s) / (e - s), 0, 1);
}

function onclick(x, y) {
    value = valueForPoint(x, y);
    notify();
    refresh();
}

function ondrag(x, y) {
    value = valueForPoint(x, y);
    notify();
    refresh();
}

function paint() {
    var w = box.rect[2] - box.rect[0];
    var h = box.rect[3] - box.rect[1];
    var cx = w * 0.5;
    var cy = h * 0.95;
    var radius = Math.min(w * 0.42, h * 0.86);
    var handleAngle = angleForValue(value);
    var hx = cx + Math.cos(handleAngle) * radius;
    var hy = cy + Math.sin(handleAngle) * radius;

    with (sketch) {
        glclearcolor(0, 0, 0, 0);
        glclear();

        shapeslice(80);

        glcolor(fillColor);
        framecircle(cx, cy, radius, radius);

        glcolor(trackColor);
        gllinewidth(thickness);
        moveto(cx + Math.cos(startAngle) * radius, cy + Math.sin(startAngle) * radius);
        for (var i = 1; i <= 64; i++) {
            var t = i / 64;
            var a = startAngle + (endAngle - startAngle) * t;
            lineto(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
        }

        glcolor(glowColor);
        gllinewidth(thickness + 8);
        moveto(cx + Math.cos(startAngle) * radius, cy + Math.sin(startAngle) * radius);
        for (var j = 1; j <= 64; j++) {
            var u = j / 64 * value;
            var aa = startAngle + (endAngle - startAngle) * u;
            lineto(cx + Math.cos(aa) * radius, cy + Math.sin(aa) * radius);
        }

        glcolor(handleColor);
        circle(handleRadius, hx, hy);
    }
}

function circle(r, x, y) {
    with (sketch) {
        moveto(x, y);
        framecircle(x, y, r, r);
    }
}

function bang() {
    notify();
}

