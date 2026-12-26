# -*- coding: utf-8 -*-
"""把 OpenStreetMap 原始数据整理成前端使用的 data/campus.json。

用法: python tools/build_data.py <overpass原始json> <输出json>

坐标系: 以 (38.9968N, 117.3080E) 为原点的局部平面坐标, x 向东, y 向北, 单位米。
地表各图层互不重叠(布尔差集), 前端可放在同一高度而不会闪烁。
"""
import json
import math
import random
import sys

import numpy as np
from PIL import Image, ImageDraw
from shapely.geometry import (LineString, MultiPolygon, Point, Polygon, box)
from shapely.affinity import translate
from shapely.ops import linemerge, polygonize, unary_union
from shapely.prepared import prep

sys.stdout.reconfigure(encoding="utf-8")
random.seed(1895)

LAT0, LON0 = 38.9968, 117.3080
KX = 111320 * math.cos(math.radians(LAT0))
KY = 110996
EXT = box(-1650, -1150, 1250, 1130)

raw = json.load(open(sys.argv[1], encoding="utf-8"))
els = raw["elements"]


def P(g):
    return ((g["lon"] - LON0) * KX, (g["lat"] - LAT0) * KY)


def geom_line(e):
    return [P(g) for g in e.get("geometry", []) if g]


def polys_of(g):
    if g.is_empty:
        return []
    if isinstance(g, Polygon):
        return [g]
    if hasattr(g, "geoms"):
        out = []
        for q in g.geoms:
            out += polys_of(q)
        return out
    return []


def lines_of(g):
    if g.is_empty:
        return []
    if isinstance(g, LineString):
        return [g]
    if hasattr(g, "geoms"):
        out = []
        for q in g.geoms:
            out += lines_of(q)
        return out
    return []


def area_geom(e):
    """way 闭合面或 multipolygon 关系 -> shapely 面"""
    if e["type"] == "way":
        pts = geom_line(e)
        if len(pts) < 4 or pts[0] != pts[-1]:
            return None
        return Polygon(pts).buffer(0)
    if e["type"] == "relation":
        outs, ins = [], []
        for m in e.get("members", []):
            if m.get("type") != "way" or "geometry" not in m:
                continue
            pts = [P(g) for g in m["geometry"] if g]
            if len(pts) > 1:
                (ins if m.get("role") == "inner" else outs).append(LineString(pts))
        if not outs:
            return None
        o = unary_union(list(polygonize(unary_union(outs))))
        if ins:
            o = o.difference(unary_union(list(polygonize(unary_union(ins)))))
        return o.buffer(0)
    return None


# ---------------------------------------------------------------- 像素 -> 局部坐标
# 参考影像裁片的范围与尺寸, 只用于把肉眼核对到的位置换算成米
CROPS = {
    "main": (380, 820, -340, 180, 1266, 1500),
    "lib": (-420, 60, -260, 180, 1500, 1380),
    "gym": (420, 800, 180, 700, 1093, 1500),
    "teach": (50, 480, -240, 180, 1500, 1469),
    "n1": (-320, 440, 180, 480, 1638, 648),
    "n2": (-20, 720, 440, 820, 1594, 821),
    "s1": (-320, 440, -480, -240, 1638, 519),
    "s2": (-130, 660, -900, -440, 1700, 993),
    "w1": (-900, -280, -480, -140, 1336, 735),
    "sc": (-480, -240, -170, 110, 1035, 1210),
    "nw": (-560, -290, 170, 370, 1163, 864),
    "rb": (-170, 70, 400, 570, 1034, 735),
    "ne": (690, 1010, 140, 380, 690, 519),
    "west": (-1150, -560, -200, 330, 1271, 1145),
    "east": (680, 960, -260, 60, 603, 691),
}


def px(crop, pts):
    x0, x1, y0, y1, w, h = CROPS[crop]
    return [(x0 + a / w * (x1 - x0), y1 - b / h * (y1 - y0)) for a, b in pts]


def pp(crop, pts):
    return Polygon(px(crop, pts)).buffer(0)


# ---------------------------------------------------------------- 校界
campus = None
for e in els:
    if e["type"] == "way" and e["id"] == 476603051:
        campus = Polygon(geom_line(e)).buffer(0)
assert campus is not None

# ---------------------------------------------------------------- 水系
water = []
for e in els:
    t = e.get("tags", {})
    if t.get("natural") == "water":
        g = area_geom(e)
        if g:
            water.append(g)
    elif t.get("waterway") in ("canal", "river") and e["type"] == "way":
        ln = LineString(geom_line(e))
        w = 11.5 if ln.distance(campus.boundary) < 45 else 7
        water.append(ln.buffer(w, cap_style=1, join_style=1))
ponds = [
    pp("ne", [(55, 172), (85, 185), (122, 190), (118, 225), (133, 272), (95, 306), (62, 270), (50, 225)]),
    pp("ne", [(110, 318), (145, 288), (190, 290), (232, 264), (246, 310), (244, 422), (185, 385)]),
    pp("ne", [(264, 342), (300, 352), (345, 368), (353, 392), (346, 445), (322, 462), (275, 440), (262, 400)]),
    pp("ne", [(355, 466), (392, 485), (440, 492), (520, 505), (535, 519), (420, 519), (375, 492)]),
]
wetland = pp("west", [(865, 245), (905, 300), (943, 350), (932, 384), (885, 385), (862, 415), (838, 455),
                      (818, 480), (825, 545), (880, 540), (915, 480), (930, 410), (965, 383), (1010, 388),
                      (1028, 418), (1090, 418), (1095, 432), (1050, 470), (1015, 492), (1010, 560), (945, 585),
                      (950, 650), (915, 735), (850, 785), (810, 822), (750, 812), (752, 720), (706, 655),
                      (712, 575), (752, 510), (775, 400), (815, 290)]).buffer(4).buffer(-4)
WATER = unary_union(water + [p.buffer(0.1) for p in ponds]).intersection(EXT).buffer(0.6).buffer(-0.6)

# ---------------------------------------------------------------- 建筑
B = {}
for e in els:
    t = e.get("tags", {})
    if "building" not in t or e["type"] == "node":
        continue
    if t.get("location") == "underground":
        continue
    g = area_geom(e)
    if g is None or g.is_empty or not g.intersects(EXT):
        continue
    c = g.centroid
    B[e["id"]] = dict(g=g, t=t, c=(c.x, c.y), inside=campus.buffer(15).contains(c))

# id: (编号, 名称, 类别, 层数, 高度, 立面, 屋面, 说明)
F = {
    7617626: ("21斋", "平园21斋", "dorm", 4, 15.6, "dorm", "flat"),
    7617627: ("22斋", "平园22斋", "dorm", 4, 15.6, "dorm", "flat"),
    7617624: ("23斋", "平园23斋", "dorm", 4, 15.6, "dorm", "flat"),
    7617625: ("24斋", "平园24斋", "dorm", 4, 15.6, "dorm", "flat"),
    528985522: ("1斋", "格园1斋", "dorm", 4, 15.6, "dorm", "flat"),
    528985524: ("2斋", "格园2斋", "dorm", 4, 15.6, "dorm", "flat"),
    528985525: ("3斋", "格园3斋", "dorm", 4, 15.6, "dorm", "flat"),
    528985520: ("4斋", "知园4斋", "dorm", 4, 15.6, "dorm", "flat"),
    528985519: ("5斋", "知园5斋", "dorm", 4, 15.6, "dorm", "flat"),
    528933955: ("6斋", "诚园6斋", "dorm", 4, 15.6, "dorm", "flat"),
    528933954: ("7斋", "诚园7斋", "dorm", 4, 15.6, "dorm", "flat"),
    528933953: ("8斋", "诚园8斋", "dorm", 4, 15.6, "dorm", "flat"),
    528910359: ("9斋", "正园9斋", "dorm", 4, 15.6, "dorm", "flat"),
    528910358: ("10斋", "正园10斋", "dorm", 4, 15.6, "dorm", "flat"),
    528910361: ("11斋", "修园11斋", "dorm", 4, 15.6, "dorm", "flat"),
    528910360: ("12斋", "修园12斋", "dorm", 4, 15.6, "dorm", "flat"),
    528988913: ("13斋", "齐园13斋", "dorm", 4, 15.6, "dorm", "flat"),
    528988915: ("14斋", "齐园14斋", "dorm", 4, 15.6, "dorm", "flat"),
    528988910: ("15斋", "齐园15斋", "dorm", 4, 15.6, "dorm", "flat"),
    528988912: ("16斋", "齐园16斋", "dorm", 4, 15.6, "dorm", "flat"),
    529012999: ("17斋", "治园17斋", "dorm", 4, 15.6, "dorm", "flat"),
    529013000: ("18斋", "治园18斋", "dorm", 4, 15.6, "dorm", "flat"),
    529013001: ("19斋", "治园19斋", "dorm", 4, 15.6, "dorm", "flat"),
    529013002: ("20斋", "治园20斋", "dorm", 4, 15.6, "dorm", "flat"),
    529013003: ("19斋增1", "治园19斋增1", "dorm", 4, 15.6, "dorm", "flat"),
    1011387988: ("25斋", "治园25斋（硕士公寓二期）", "dorm", 6, 21.7, "dorm", "slate"),
    918325342: ("26斋", "治园26斋（硕士公寓二期）", "dorm", 6, 21.7, "dorm", "slate"),
    528985521: ("留园", "留学生公寓（留园）", "dorm", 4, 15.6, "dorm", "slate"),
    528985523: ("留园", "留学生公寓（留园）", "dorm", 4, 15.6, "dorm", "slate"),
    528985526: ("留园餐厅", "留学生餐厅", "canteen", 3, 13.5, "canteen", "flat"),
    528934967: ("菊园", "菊园（学六食堂 · 清真餐厅）", "canteen", 2, 11, "canteen", "flat"),
    528934968: ("梅园", "梅园（学一食堂）", "canteen", 3, 14, "canteen", "flat"),
    528910364: ("兰园", "兰园（学二食堂）", "canteen", 3, 14, "canteen", "flat"),
    528910355: ("棠园", "棠园（学三食堂）", "canteen", 3, 13.5, "canteen", "grey"),
    528988923: ("竹园", "竹园（学四食堂）", "canteen", 3, 13.5, "canteen", "flat"),
    528910351: ("桃园", "桃园（学五食堂）", "canteen", 3, 13.5, "canteen", "flat"),
    528910365: ("后勤", "后勤保障部", "admin", 2, 9, "canteen", "flat"),
    528933956: ("保卫处", "保卫处", "admin", 3, 12, "teach", "flat"),
    528910356: ("信网中心", "信息与网络中心", "admin", 4, 16, "teach", "flat"),
    528910357: ("能源站", "能源站", "service", 2, 9.5, "solid", "flat"),
    528929996: ("能源站", "能源站", "service", 2, 9, "solid", "flat"),
    528988925: ("能源站", "能源站", "service", 2, 9, "solid", "flat"),
    528985517: ("自行车中心", "自行车管理中心", "service", 2, 8.5, "canteen", "flat"),
    528985518: ("修车铺", "自行车修理铺", "service", 1, 4.5, "solid", "flat"),
    528908365: ("44楼", "44公共教学楼", "teach", 3, 15, "teach", "grey"),
    528910362: ("45楼", "45公共教学楼", "teach", 4, 19, "teach", "flat"),
    528910363: ("46楼", "46公共教学楼", "teach", 4, 19, "teach", "flat"),
    528911747: ("47楼", "47楼 · 计算机实验教学楼", "teach", 4, 19, "teach", "flat"),
    528911746: ("48楼", "48楼 · 实验教学楼", "teach", 4, 19, "teach", "flat"),
    528911745: ("49楼", "49楼 · 实验教学楼", "teach", 4, 19, "teach", "flat"),
    528927157: ("32楼", "主楼（32教学楼）", "teach", 7, 31.2, "main", "special"),
    528927158: ("33楼", "33教学楼（文科组团）", "teach", 3, 13, "teach", "special"),
    528927159: ("31楼", "31教学楼（理学院·材料学院）", "teach", 4, 18, "teach", "special"),
    528929251: ("1895", "杏荪楼（1895 行政服务中心）", "admin", 4, 20, "dark", "special"),
    528929252: ("50楼", "50教学楼（化工学院）", "teach", 5, 21, "teach", "equip"),
    528929255: ("51楼", "51教学楼", "teach", 5, 21, "teach", "equip"),
    528929254: ("52楼", "52教学楼", "teach", 5, 21, "teach", "equip"),
    528929256: ("53楼", "53教学楼", "teach", 5, 21, "teach", "equip"),
    528929253: ("54楼", "54教学楼", "teach", 5, 21, "teach", "equip"),
    528933946: ("55楼", "55教学楼（智能与计算学部）", "teach", 5, 21.6, "teach", "flat"),
    528988908: ("43楼", "43教学楼（环境·建工·求是学部）", "teach", 4, 18.5, "teach", "flat"),
    528988926: ("37楼", "37教学楼（机械学院）", "teach", 4, 19, "mech", "grey"),
    529020693: ("36楼", "36教学楼（力学大楼）", "teach", 4, 19, "mech", "grey"),
    529020695: ("35楼", "35教学楼（实践教学中心）", "teach", 4, 18.6, "mech", "slate"),
    529020689: ("34楼", "34教学楼（热动力大楼）", "teach", 4, 18.4, "mech", "equip"),
    529121309: ("42楼", "42教学楼（水利馆）", "lab", 2, 14, "lab", "metal"),
    529121310: ("41楼", "41教学楼", "lab", 3, 14.5, "lab", "metal"),
    529121311: ("40楼", "40教学楼", "lab", 3, 13, "lab", "metal"),
    7618867: ("39楼", "39教学楼", "lab", 3, 15, "lab", "metal"),
    7618868: ("38楼", "38教学楼", "lab", 3, 17, "lab", "metal"),
    1212174280: ("56楼", "56教学楼（模拟中心）", "lab", 3, 16, "lab", "grey"),
    1212174281: ("地震模拟", "国家大型地震工程模拟研究设施", "lab", 4, 39, "lab", "special"),
    918149901: ("未来技术", "未来技术学院", "teach", 5, 20, "teach", "flat"),
    528929257: ("体育馆", "综合体育馆", "sport", 3, 23.35, "gym", "special"),
    528929258: ("游泳馆", "游泳馆", "sport", 2, 17, "gym", "special"),
    528910348: ("学生中心", "大通学生中心", "culture", 4, 16, "teach", "special"),
    12461401: ("图书馆", "郑东图书馆", "culture", 4, 22, "lib", "special"),
    528933957: ("青园", "青年教师公寓（青园）", "resid", 13, 42, "resid", "tile"),
    528933958: ("青园", "青年教师公寓（青园）", "resid", 13, 42, "resid", "tile"),
    528933959: ("青园", "青年教师公寓（青园）", "resid", 13, 42, "resid", "tile"),
    528933960: ("青园", "青年教师公寓（青园）", "resid", 13, 42, "resid", "tile"),
    528933961: ("专家楼", "克拉酒店", "service", 5, 18, "resid", "tile"),
    528933962: ("专家楼", "克拉酒店", "service", 5, 18, "resid", "tile"),
    529020673: ("指挥部", "校区建设指挥部", "admin", 3, 11, "canteen", "tile"),
    528929250: ("工会", "校工会", "admin", 2, 8.5, "canteen", "slate"),
    528929232: ("岗亭", "东门治安岗亭", "service", 1, 4.6, "solid", "slate"),
    528929233: ("岗亭", "东门治安岗亭", "service", 1, 4.6, "solid", "slate"),
}

buildings = []


def ring(c):
    return [[round(x, 2), round(y, 2)] for x, y in list(c.coords)[:-1]]


def add(bid, no, name, cat, lv, h, style, roof, g, inside=True, src="osm"):
    g = g.simplify(0.12)
    ps = [p for p in polys_of(g) if p.area > 12]
    if not ps:
        return
    c = max(ps, key=lambda p: p.area).representative_point()
    buildings.append(dict(
        id=bid, no=no, name=name, cat=cat, lv=lv, h=h, st=style, rf=roof, inn=int(inside), src=src,
        c=[round(c.x, 1), round(c.y, 1)],
        a=round(sum(p.area for p in ps)),
        p=[[ring(p.exterior)] + [ring(i) for i in p.interiors] for p in ps]))


unnamed = 0
for bid, b in B.items():
    t, g = b["t"], b["g"]
    if bid in F:
        add(bid, *F[bid], g, True)
        continue
    kind = t.get("building")
    lv = int(t.get("building:levels", 0) or 0)
    if b["inside"]:
        unnamed += 1
        lv = lv or (4 if g.area > 700 else 2 if g.area > 150 else 1)
        st, rf = ("teach", "flat") if g.area > 300 else ("solid", "flat")
        add(bid, "", t.get("name", ""), "teach" if g.area > 700 else "service", lv, lv * 3.9 + 1, st, rf, g, True)
    else:
        lv = lv or (5 if g.area > 500 else 2)
        add(bid, "", t.get("name", ""), "outer", lv, lv * 3.5 + 1, "outer", "flat", g, False)

# OSM 中尚未绘制、按影像核对补充的建筑
X = [
    ("三问园学生公寓", "dorm", 10, 34.6, "dorm", "slate", "nw", [(345, 418), (634, 418), (634, 485), (345, 485)]),
    ("三问园学生公寓", "dorm", 10, 34.6, "dorm", "slate", "nw", [(706, 418), (995, 418), (995, 485), (706, 485)]),
    ("三问园学生公寓", "dorm", 10, 34.6, "dorm", "slate", "nw", [(345, 672), (634, 672), (634, 738), (345, 738)]),
    ("三问园学生公寓", "dorm", 10, 34.6, "dorm", "slate", "nw", [(706, 660), (995, 660), (995, 738), (706, 738)]),
    ("三问园配套楼", "service", 2, 9, "canteen", "slate", "nw", [(675, 528), (1045, 535), (1045, 580), (675, 578)]),
    ("三问园食堂", "service", 3, 12, "canteen", "grey", "nw", [(386, 110), (530, 110), (530, 318), (398, 318)]),
    ("配套用房", "service", 2, 8, "solid", "grey", "nw", [(373, 534), (424, 534), (424, 612), (373, 612)]),
    ("停车棚", "service", 1, 5, "solid", "metal", "n1", [(468, 288), (497, 288), (497, 378), (468, 378)]),
    ("沉浸式农业体验站", "service", 1, 6, "solid", "red", "west", [(576, 352), (608, 358), (597, 420), (564, 415)]),
    ("温室管理房", "service", 1, 6, "solid", "blue", "west", [(538, 508), (572, 512), (562, 568), (529, 565)]),
    ("温室", "service", 1, 6, "solid", "grey", "west", [(547, 480), (588, 484), (586, 513), (544, 508)]),
    ("水榭", "service", 1, 5, "solid", "slate", "ne", [(184, 194), (206, 194), (206, 224), (184, 224)]),
    ("湖滨连廊", "service", 1, 4.5, "canteen", "metal", "ne", [(376, 236), (528, 362), (522, 373), (369, 247)]),
    ("湖滨连廊", "service", 1, 4.5, "canteen", "slate", "ne", [(536, 366), (595, 412), (584, 424), (529, 381)]),
    ("南运动区更衣室", "service", 2, 7.5, "canteen", "flat", "s2", [(1470, 98), (1516, 98), (1516, 148), (1470, 148)]),
    ("南运动区用房", "service", 2, 7.5, "canteen", "flat", "s2", [(1470, 420), (1555, 424), (1555, 466), (1470, 466)]),
]
for i, (n, cat, lv, h, st, rf, cr, pts) in enumerate(X):
    # 影像非正射: 屋顶相对地面向西南偏移约 (0.42h, 0.14h), 换算回地面位置
    add(9000 + i, "", n, cat, lv, h, st, rf, translate(pp(cr, pts), 0.42 * h, 0.14 * h), True, "img")

rb = pp("rb", [(137, 420), (375, 328), (680, 188), (742, 183), (792, 318), (640, 372), (500, 425), (572, 492),
               (555, 515), (225, 640)]).difference(
    pp("rb", [(235, 470), (400, 415), (445, 448), (440, 470), (300, 530), (255, 520)]))
add(9100, "", "新建教学科研楼", "teach", 5, 21, "teach", "equip", translate(rb, 0.42 * 21, 0.14 * 21), True, "img")

ALLB = unary_union([Polygon(p[0]) for b in buildings for p in b["p"]])
ALLB_IN = unary_union([Polygon(p[0]) for b in buildings if b["inn"] for p in b["p"]])

# ---------------------------------------------------------------- 道路
RW = dict(motorway=15, motorway_link=8, primary=11, primary_link=7, secondary=10, secondary_link=6.5, tertiary=9,
          tertiary_link=6, unclassified=7, residential=7.6, living_street=6, service=5, track=3.4, construction=7)
PW = dict(cycleway=3.6, footway=2.3, path=2.0, pedestrian=6.5, steps=3)
road_g, path_g, bike_g, ped_g, main_g = [], [], [], [], []
road_lines, bridges = [], []
for e in els:
    t = e.get("tags", {})
    hw = t.get("highway")
    if not hw or e["type"] != "way":
        continue
    pts = geom_line(e)
    if len(pts) < 2:
        continue
    ln = LineString(pts)
    if not ln.intersects(EXT) or t.get("tunnel") == "yes":
        continue
    if t.get("area") == "yes" or (hw == "pedestrian" and pts[0] == pts[-1] and len(pts) > 3 and t.get("area") != "no"
                                  and Polygon(pts).buffer(0).area > 1500 and t.get("area") == "yes"):
        ped_g.append(Polygon(pts).buffer(0))
        continue
    if hw in RW:
        w = RW[hw]
        lanes = t.get("lanes")
        if lanes and hw in ("motorway", "primary", "secondary"):
            try:
                w = max(w, float(lanes) * 3.6 + 1)
            except ValueError:
                pass
        inside = campus.contains(ln.centroid)
        if hw == "service" and inside and ln.length > 90:  # 校内主路在 OSM 中多标为 service
            hw, w = "residential", 7.2
        road_g.append(ln.buffer(w / 2, cap_style=1 if hw != "motorway" else 2, join_style=1))
        road_lines.append((ln, w, hw, inside, t.get("bridge") == "yes", t.get("oneway") == "yes"))
        if inside and hw in ("residential", "unclassified", "tertiary", "living_street", "secondary"):
            main_g.append(ln.buffer(w / 2, join_style=1))
    elif hw in PW:
        buf = ln.buffer(PW[hw] / 2, cap_style=2, join_style=1)
        br = t.get("bridge") == "yes"
        if hw == "cycleway":
            bike_g.append((buf, br))
        elif hw == "pedestrian":
            ped_g.append(buf)
        else:
            path_g.append((buf, br))

# 三问桥: 眼形双肢桥, 前端单独建模, 这里挖掉平面桥面
SANWEN = pp("teach", [(1250, 752), (1455, 748), (1455, 806), (1250, 803)])
ROAD = unary_union(road_g).intersection(EXT).buffer(0.8).buffer(-0.8)

# ---------------------------------------------------------------- 广场
plaza = {}
plaza["stone"] = unary_union([
    pp("teach", [(1180, 566), (1238, 568), (1252, 690), (1256, 775), (1253, 860), (1240, 987), (1172, 987), (1168, 908),
                 (1130, 908), (1105, 860), (980, 830), (980, 705), (1060, 700), (1060, 632), (1180, 632)]),
    pp("teach", [(60, 640), (215, 640), (215, 708), (985, 706), (985, 850), (60, 868)]),
    pp("main", [(243, 612), (470, 612), (470, 680), (243, 680)]),
    pp("main", [(850, 640), (985, 668), (1266, 765), (1266, 868), (1140, 830), (960, 795), (840, 735)]),
    pp("east", [(0, 235), (100, 250), (425, 378), (440, 400), (400, 432), (85, 325), (0, 292)]),
    pp("sc", [(430, 640), (560, 640), (740, 530), (980, 550), (1035, 640), (1090, 720), (1090, 880), (760, 950),
              (740, 1010), (420, 1010), (240, 1005), (228, 990), (420, 955), (540, 965), (640, 945), (590, 900),
              (560, 830), (515, 770), (455, 770), (425, 700)]),
    pp("sc", [(145, 425), (222, 352), (560, 392), (570, 300), (980, 300), (980, 372), (300, 452), (290, 580),
              (440, 615), (430, 700), (280, 718), (62, 683)]),
    pp("sc", [(230, 990), (355, 1015), (425, 1210), (330, 1210)]),
    pp("gym", [(75, 1350), (400, 1350), (400, 1470), (75, 1470)]),
    pp("n1", [(525, 502), (708, 502), (708, 605), (525, 605)]),
    pp("n1", [(1365, 505), (1430, 505), (1460, 612), (1350, 612)]),
    pp("s1", [(530, 78), (710, 78), (710, 170), (530, 170)]),
    pp("s1", [(600, 372), (655, 372), (660, 430), (600, 430)]),
    pp("s1", [(1335, 80), (1420, 80), (1420, 185), (1335, 185)]),
    pp("w1", [(655, 360), (770, 405), (700, 590), (590, 545)]),
    pp("n2", [(690, 410), (760, 390), (780, 470), (720, 490)]),
    pp("teach", [(228, 215), (490, 212), (490, 240), (228, 240)]),
    pp("teach", [(798, 215), (985, 215), (985, 242), (798, 242)]),
    pp("teach", [(225, 1352), (478, 1352), (478, 1386), (225, 1386)]),
    pp("teach", [(812, 1352), (985, 1352), (985, 1386), (812, 1386)]),
    pp("gym", [(80, 200), (262, 200), (262, 360), (80, 360)]),
    pp("gym", [(275, 640), (345, 640), (345, 935), (275, 935)]),
])
MC = (627.0, -40.0)  # 宣怀广场圆心, 下面按 OSM 主楼环形轮廓重新拟合
mb = B[528927157]["g"]
hull_pts = np.array(max(polys_of(mb), key=lambda p: p.area).exterior.coords)
# 对外圈点做最小二乘圆拟合
d = np.hypot(hull_pts[:, 0] - MC[0], hull_pts[:, 1] - MC[1])
o = hull_pts[(d > 74) & (d < 84)]
A = np.c_[2 * o, np.ones(len(o))]
sol = np.linalg.lstsq(A, (o ** 2).sum(1), rcond=None)[0]
MC = (float(sol[0]), float(sol[1]))
MR = float(math.sqrt(sol[2] + MC[0] ** 2 + MC[1] ** 2))
print("主楼圆心/外半径", MC, MR, "内圈", float(np.sort(np.hypot(hull_pts[:, 0] - MC[0], hull_pts[:, 1] - MC[1]))[:8].mean()))
plaza["stone"] = plaza["stone"].union(Point(MC).buffer(56, 96))

lawns = unary_union(
    [pp("teach", q) for q in (
        [(365, 757), (443, 757), (443, 810), (365, 810)], [(460, 740), (528, 740), (528, 815), (460, 815)],
        [(546, 740), (632, 740), (632, 797), (546, 797)], [(697, 757), (788, 757), (788, 808), (697, 808)],
        [(806, 740), (870, 740), (870, 803), (806, 803)], [(890, 740), (925, 740), (945, 795), (890, 795)],
        [(272, 795), (300, 742), (335, 742), (335, 805), (290, 808)], [(75, 800), (155, 800), (155, 832), (75, 832)])] +
    [pp("n1", q) for q in ([(533, 520), (565, 520), (565, 595), (533, 595)], [(672, 520), (702, 520), (702, 595), (672, 595)])] +
    [pp("s1", q) for q in ([(535, 100), (570, 90), (590, 120), (560, 145)], [(650, 85), (690, 78), (705, 105), (660, 118)],
                           [(640, 138), (700, 125), (705, 165), (660, 165)], [(545, 150), (590, 140), (600, 165), (548, 168)])] +
    [pp("sc", q) for q in ([(690, 640), (745, 580), (770, 575), (770, 615), (720, 640)], [(790, 572), (815, 572), (865, 632), (790, 632)],
                           [(230, 575), (440, 618), (438, 645), (228, 612)])] +
    [pp("main", q) for q in ([(1020, 735), (1160, 770), (1140, 825), (1018, 775)],)])
deck = unary_union([pp("sc", [(515, 748), (770, 750), (860, 915), (640, 945), (590, 900), (570, 830)]),
                    pp("sc", [(215, 615), (432, 650), (428, 700), (210, 662)]),
                    pp("sc", [(200, 455), (275, 458), (240, 555), (168, 545)]),
                    pp("teach", [(95, 742), (295, 742), (270, 797), (95, 797)])])
POOL = unary_union([pp("teach", [(1060, 634), (1130, 634), (1130, 742), (1060, 742)])])

# ---------------------------------------------------------------- 运动场
sport = dict(track=[], pitch=[], court=[])
seen = []
for e in els:
    t = e.get("tags", {})
    lz = t.get("leisure")
    if lz not in ("pitch", "track"):
        continue
    g = area_geom(e)
    if g is None or not campus.buffer(5).contains(g.centroid):
        continue
    if any(g.symmetric_difference(s).area < 0.15 * g.area for s in seen):
        continue
    seen.append(g)
    kind = "track" if lz == "track" else "pitch" if g.area > 3000 else "court"
    sport[kind].append(g)
print("运动场", {k: [round(g.area) for g in v] for k, v in sport.items()})

pitch_items = []


def obb(g):
    r = g.minimum_rotated_rectangle
    c = list(r.exterior.coords)
    a, b_, c_ = c[0], c[1], c[2]
    e1 = (b_[0] - a[0], b_[1] - a[1])
    e2 = (c_[0] - b_[0], c_[1] - b_[1])
    l1, l2 = math.hypot(*e1), math.hypot(*e2)
    if l1 < l2:
        e1, e2, l1, l2 = e2, e1, l2, l1
    return dict(c=[round(r.centroid.x, 2), round(r.centroid.y, 2)], L=round(l1, 2), W=round(l2, 2),
                a=round(math.atan2(e1[1], e1[0]), 4))


TRACK = max(sport["track"], key=lambda g: g.area) if sport["track"] else None
if TRACK is not None:
    solid = Polygon(TRACK.exterior) if isinstance(TRACK, Polygon) else TRACK.convex_hull
    pitch_items.append(dict(k="track", **obb(solid)))
    TRACK = solid
for g in sport["pitch"]:
    pitch_items.append(dict(k="soccer", **obb(g)))
for g in sport["court"]:
    o_ = obb(g)
    k = "basket" if o_["W"] > 12.5 and o_["L"] < 34 else "tennis"
    if o_["L"] > 34:
        k = "soccer5"
    if g.centroid.y < -440:
        k = "soccer5" if o_["L"] > 30 else ("basket" if g.centroid.x > 480 else "tennis")
    elif g.centroid.y < 420:
        k = "tennis"
    else:
        k = "basket"
    pitch_items.append(dict(k=k, **o_))
# 南运动区轮滑场
pitch_items.append(dict(k="rink", **obb(pp("s2", [(1480, 318), (1685, 318), (1685, 398), (1480, 398)]))))
SPORT = unary_union(([TRACK] if TRACK is not None else []) + sport["pitch"] + sport["court"]
                    + [pp("s2", [(1480, 318), (1685, 318), (1685, 398), (1480, 398)])])
SPORT_PAD = unary_union([
    pp("gym", [(350, 805), (555, 805), (555, 935), (350, 935)]), pp("gym", [(763, 808), (943, 808), (943, 935), (763, 935)]),
    pp("gym", [(655, 300), (735, 275), (800, 430), (925, 700), (925, 800), (655, 800)]),
    pp("s2", [(1222, 56), (1303, 56), (1303, 218), (1222, 218)]), pp("s2", [(1312, 56), (1442, 56), (1442, 218), (1312, 218)]),
    pp("s2", [(1224, 228), (1444, 228), (1444, 470), (1224, 470)])])

# ---------------------------------------------------------------- 停车场
parking = []
for e in els:
    if e.get("tags", {}).get("amenity") == "parking" and e["type"] in ("way", "relation"):
        g = area_geom(e)
        if g is not None and g.intersects(EXT):
            parking.append(g)
parking += [pp("n1", [(500, 286), (785, 286), (785, 378), (500, 378)]), pp("n1", [(640, 88), (795, 88), (795, 215), (640, 215)]),
            pp("east", [(485, 288), (518, 298), (490, 382), (455, 370)]), pp("east", [(410, 462), (460, 475), (430, 555), (392, 548)]),
            pp("main", [(1000, 40), (1135, 85), (1110, 165), (985, 120)]), pp("sc", [(985, 300), (1035, 300), (1110, 440), (1035, 560), (985, 555)]),
            pp("s2", [(1235, 690), (1330, 690), (1330, 760), (1235, 730)]), pp("nw", [(215, 640), (335, 640), (335, 735), (215, 735)])]
PARK = unary_union(parking)

# ---------------------------------------------------------------- 绿地
green, forest, farm = [], [], []
for e in els:
    t = e.get("tags", {})
    lu, na, lz = t.get("landuse"), t.get("natural"), t.get("leisure")
    if lu in ("grass", "meadow") or na == "grassland" or lz in ("park", "garden"):
        k = green
    elif lu == "forest" or na == "wood":
        k = forest
    elif lu == "farmland":
        k = farm
    else:
        continue
    g = area_geom(e)
    if g is not None and g.intersects(EXT):
        k.append(g)

# ---------------------------------------------------------------- 分层求差 (先到先得)
taken = WATER
layers = {}


def put(name, g, over_water=False, simp=0.06):
    global taken
    g = g.intersection(EXT).buffer(0)
    g = g.difference(taken if not over_water else unary_union([taken.difference(WATER)]))
    g = g.simplify(simp).buffer(0)
    ps = [p for p in polys_of(g) if p.area > 0.8]
    layers.setdefault(name, [])
    layers[name] += ps
    taken = taken.union(unary_union(ps)) if ps else taken


put("road", ROAD, True)
put("pool", POOL)
path_br = unary_union([b for b, br in path_g + bike_g if br]) if any(br for _, br in path_g + bike_g) else Polygon()
put("bike", unary_union([b for b, br in bike_g]).difference(ALLB_IN))
sp_t = unary_union(sport["pitch"] + sport["court"] + ([TRACK] if TRACK is not None else []))
put("sport", SPORT)
put("sportpad", SPORT_PAD)
put("lawn", lawns)
put("deck", deck)
put("plaza", plaza["stone"])
put("ped", unary_union(ped_g).difference(SANWEN))
put("path", unary_union([b for b, br in path_g] + ([path_br] if not path_br.is_empty else [])))
put("parking", PARK.difference(ALLB_IN))
MAIN = unary_union(main_g)
put("curbgreen", MAIN.buffer(2.0, join_style=1).intersection(campus).difference(ALLB_IN.buffer(1)))
put("walk", MAIN.buffer(4.4, join_style=1).intersection(campus))
put("apron", ALLB_IN.buffer(2.6, join_style=2))
put("wetland", wetland)
put("forest", unary_union(forest).union(campus.boundary.buffer(38).intersection(campus.buffer(26))))
put("grass", unary_union(green))
put("farm", unary_union(farm).union(
    pp("west", [(60, 520), (150, 260), (300, 160), (520, 250), (460, 420), (420, 600), (470, 830), (650, 960), (380, 1120), (200, 1000), (90, 800)])))
put("campus", campus)
put("base", EXT)
for k, v in layers.items():
    print(f"{k:10s} {len(v):4d} 块 {sum(p.area for p in v):12.0f} m2")

# 桥: 道路与水面的交
WI = WATER.buffer(-0.5)
for ln, w, hw, inside, br, ow in road_lines:
    for seg in lines_of(ln.intersection(WATER)):
        if seg.length < 6:
            continue
        c = list(seg.coords)
        a, b_ = Point(c[0]), Point(c[-1])
        dx, dy = b_.x - a.x, b_.y - a.y
        L = math.hypot(dx, dy)
        if L < 6:
            continue
        ux, uy = dx / L, dy / L
        bridges.append(dict(a=[round(a.x - ux * 2, 2), round(a.y - uy * 2, 2)], b=[round(b_.x + ux * 2, 2), round(b_.y + uy * 2, 2)],
                            w=round(w, 1), inn=int(campus.buffer(40).contains(seg.centroid)), hw=hw))
print("桥", len(bridges))

# ---------------------------------------------------------------- 道路标线中心线
marks = []
merged = {}
for ln, w, hw, inside, br, ow in road_lines:
    if hw in ("service", "track", "construction", "living_street"):
        continue
    merged.setdefault((hw, round(w, 1), inside, ow), []).append(ln)
for (hw, w, inside, ow), ls in merged.items():
    m = linemerge(ls) if len(ls) > 1 else ls[0]
    for q in lines_of(m.intersection(EXT)):
        if q.length > 18:
            marks.append(dict(w=w, k=hw, o=int(ow), inn=int(inside), l=[[round(x, 2), round(y, 2)] for x, y in q.simplify(0.1).coords]))

# ---------------------------------------------------------------- 植被
S = 2  # 每米像素
W_, H_ = int((EXT.bounds[2] - EXT.bounds[0]) * S), int((EXT.bounds[3] - EXT.bounds[1]) * S)


def raster(geoms, grow=0.0):
    im = Image.new("L", (W_, H_), 0)
    dr = ImageDraw.Draw(im)
    for g in geoms:
        for p in polys_of(g.buffer(grow) if grow else g):
            f = lambda c: [((x - EXT.bounds[0]) * S, (EXT.bounds[3] - y) * S) for x, y in c.coords]
            dr.polygon(f(p.exterior), fill=1)
            for i in p.interiors:
                dr.polygon(f(i), fill=0)
    return np.array(im, dtype=bool)


hard = raster([unary_union(layers[k]) for k in ("road", "pool", "bike", "sport", "sportpad", "deck", "plaza", "ped", "path", "parking")], 0.7)
hard |= raster([ALLB], 2.6) | raster([WATER], 0.8)
lib_court_area = None


def free(x, y):
    i, j = int((EXT.bounds[3] - y) * S), int((x - EXT.bounds[0]) * S)
    return 0 <= i < H_ and 0 <= j < W_ and not hard[i, j]


grid = {}


def spaced(x, y, r):
    cx, cy = int(x // 6), int(y // 6)
    k = int(r // 6) + 1
    for a in range(cx - k, cx + k + 1):
        for b_ in range(cy - k, cy + k + 1):
            for q in grid.get((a, b_), ()):
                if (q[0] - x) ** 2 + (q[1] - y) ** 2 < r * r:
                    return False
    return True


trees = []  # x, y, 种类, 尺度
# 0 国槐/白蜡 1 银杏 2 法桐 3 垂柳 4 海棠 5 松柏 6 灌木球 7 杨树


def tree(x, y, k, s, r=3.2, chk=True):
    if chk and not free(x, y):
        return False
    if not spaced(x, y, r):
        return False
    trees.append([round(x, 1), round(y, 1), k, round(s, 2)])
    grid.setdefault((int(x // 6), int(y // 6)), []).append((x, y))
    return True


for e in els:  # OSM 逐株记录
    if e["type"] == "node" and e.get("tags", {}).get("natural") == "tree":
        x, y = P(e)
        if EXT.contains(Point(x, y)):
            tree(x, y, 1, random.uniform(0.8, 1.05), 1.5, False)

MAIN_IN = [r for r in road_lines if r[3] and r[2] in ("residential", "unclassified", "tertiary", "living_street", "secondary")]
for n, (ln, w, hw, *_r) in enumerate(MAIN_IN):  # 行道树
    horiz = abs(ln.coords[-1][0] - ln.coords[0][0]) > abs(ln.coords[-1][1] - ln.coords[0][1])
    sp = 0 if horiz else 2
    for side in (-1, 1):
        off = w / 2 + 1.6
        s = 3.0
        while s < ln.length - 2:
            p0, p1 = ln.interpolate(s), ln.interpolate(min(s + 0.5, ln.length))
            dx, dy = p1.x - p0.x, p1.y - p0.y
            L = math.hypot(dx, dy) or 1
            tree(p0.x - dy / L * off * side, p0.y + dx / L * off * side, sp, random.uniform(0.72, 1.0), 4.2)
            s += 6.4


def scatter(poly, per, pick, r=3.4, jitter=None, cap=99999):
    n = 0
    for p in polys_of(poly):
        pr = prep(p)
        x0, y0, x1, y1 = p.bounds
        for _ in range(int(p.area / per)):
            x, y = random.uniform(x0, x1), random.uniform(y0, y1)
            tries = 0
            while not pr.contains(Point(x, y)) and tries < 6:
                x, y = random.uniform(x0, x1), random.uniform(y0, y1)
                tries += 1
            if tries >= 6:
                continue
            k, s = pick(x, y)
            if tree(x, y, k, s, r):
                n += 1
                if n >= cap:
                    return n
    return n


LAKE = max(polys_of(WATER.intersection(campus.buffer(-60))), key=lambda p: p.area)
LAKE_BELT = LAKE.buffer(46).difference(LAKE).intersection(campus.buffer(-40))


def pick_lake(x, y):
    dd = LAKE.distance(Point(x, y))
    r = random.random()
    if dd < 7 and r < 0.5:
        return 3, random.uniform(0.75, 1.1)
    if r < 0.24:
        return 4, random.uniform(0.7, 1.1)
    if r < 0.42:
        return 5, random.uniform(0.6, 1.0)
    if r < 0.62:
        return 6, random.uniform(0.7, 1.3)
    return random.choice((0, 0, 2, 1)), random.uniform(0.6, 1.0)


belt_outer = LAKE_BELT.difference(box(-210, -230, 440, 125)).difference(box(-420, -200, -200, 110))
print("湖岸带", scatter(belt_outer, 26, pick_lake, 3.4))
print("半岛园", scatter(unary_union([pp("lib", [(280, 195), (620, 195), (620, 430), (210, 430)]),
                                  pp("lib", [(60, 960), (620, 900), (620, 1240), (200, 1190)]),
                                  pp("lib", [(695, 390), (945, 390), (945, 990), (695, 990)])]), 62, pick_lake, 3.8))
print("内岛岸", scatter(LAKE.buffer(20).difference(LAKE).intersection(box(-210, -240, 440, 130)), 46, pick_lake, 3.6))
scatter(unary_union(layers["grass"]).intersection(campus).difference(LAKE_BELT).difference(
    unary_union([pp("main", [(870, 1040), (1245, 1140), (1115, 1500), (750, 1500)]), pp("main", [(1200, 130), (1266, 130), (1266, 510), (1115, 460)])])
    if False else Polygon()), 230, pick_lake, 4.5)

moat = campus.boundary.buffer(38).intersection(campus.buffer(26)).difference(WATER.buffer(1.5))
print("护校河林带", scatter(moat, 46, lambda x, y: (random.choice((7, 7, 0, 3)), random.uniform(0.7, 1.05)), 4.0))


def pick_block(x, y):
    r = random.random()
    if r < 0.2:
        return 4, random.uniform(0.6, 0.95)
    if r < 0.32:
        return 5, random.uniform(0.5, 0.85)
    if r < 0.55:
        return 6, random.uniform(0.6, 1.2)
    return random.choice((0, 2, 2, 1)), random.uniform(0.5, 0.85)


blocks = ALLB_IN.buffer(17).intersection(campus).difference(LAKE_BELT.buffer(-8))
print("楼间绿化", scatter(blocks, 88, pick_block, 4.0))
print("湿地周边", scatter(wetland.buffer(26).difference(wetland), 95, lambda x, y: (random.choice((3, 0, 6, 5)), random.uniform(0.5, 0.9)), 4))

# 校外林地: 稀疏成片
outside = unary_union(forest).difference(campus.buffer(30))
print("校外林带", scatter(outside, 150, lambda x, y: (random.choice((7, 7, 0)), random.uniform(0.7, 1.05)), 5.2, cap=2600))

# 图书馆内院树阵 (法桐)
lib_ring = max((b for b in buildings if b["id"] == 12461401), key=lambda b: b["a"])
xs = [q[0] for q in lib_ring["p"][0][0]]
ys = [q[1] for q in lib_ring["p"][0][0]]
LB = (min(xs), min(ys), max(xs), max(ys))
print("图书馆外包", LB, "孔", len(lib_ring["p"][0]) - 1)
cx = LB[0] + 25.6 + 36
cy = LB[1] + 30 + 36
for j in range(7):
    for i in range(9):
        x, y = cx - 28 + i * 7, cy - 6 + j * 5.6
        if abs(x - cx) < 5:  # 中轴留空, 露出门斗与水池
            continue
        if j == 6 and i in (3, 5):
            continue
        tree(x, y, 2, random.uniform(0.62, 0.8), 3, False)

shrubline = []
print("树木总数", len(trees))

# 路灯
lamps = []
for ln, w, hw, *_r in MAIN_IN:
    s, side = 9.0, 1
    while s < ln.length - 5:
        p0, p1 = ln.interpolate(s), ln.interpolate(min(s + 0.5, ln.length))
        dx, dy = p1.x - p0.x, p1.y - p0.y
        L = math.hypot(dx, dy) or 1
        off = w / 2 + 0.9
        x, y = p0.x - dy / L * off * side, p0.y + dx / L * off * side
        if all((x - q[0]) ** 2 + (y - q[1]) ** 2 > 100 for q in lamps[-60:]):
            lamps.append([round(x, 1), round(y, 1), round(math.atan2(dx * side * -1, -dy * side * -1), 2)])
        side = -side
        s += 27
print("路灯", len(lamps))

# 停着的车: 停车场内按行列
cars = []
for g in polys_of(PARK.difference(ALLB_IN.buffer(1)).difference(ROAD)):
    if g.area < 120 or not campus.buffer(30).contains(g.centroid):
        continue
    o_ = obb(g)
    ca, sa = math.cos(o_["a"]), math.sin(o_["a"])
    v, row = -o_["W"] / 2 + 3, 0
    pr = prep(g.buffer(-1.6))
    while v < o_["W"] / 2 - 2:
        u = -o_["L"] / 2 + 2
        while u < o_["L"] / 2 - 1.5:
            x, y = o_["c"][0] + u * ca - v * sa, o_["c"][1] + u * sa + v * ca
            if random.random() < 0.55 and pr.contains(Point(x, y)):
                cars.append([round(x, 1), round(y, 1), round(o_["a"] + math.pi / 2 * (1 if row % 2 else -1), 3)])
            u += 2.7
        v += 5.3 if row % 2 == 0 else 11.5
        row += 1
print("车", len(cars))

# ---------------------------------------------------------------- 输出
out = dict(
    meta=dict(origin=[LAT0, LON0], osm=raw["osm3s"]["timestamp_osm_base"], unit="m",
              license="Map data © OpenStreetMap contributors, ODbL 1.0"),
    ext=[round(v) for v in EXT.bounds],
    campus=ring(campus.simplify(0.5).exterior),
    layers={k: [[ring(p.exterior)] + [ring(i) for i in p.interiors] for p in v] for k, v in layers.items()},
    water=[[ring(p.exterior)] + [ring(i) for i in p.interiors] for p in polys_of(WATER.simplify(0.12))],
    buildings=buildings, bridges=bridges, marks=marks, pitches=pitch_items,
    main=dict(c=[round(MC[0], 2), round(MC[1], 2)], r=round(MR, 2)),
    lib=[round(v, 2) for v in LB],
    trees=trees, lamps=lamps, cars=cars)
json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("建筑", len(buildings), "校内未命名", unnamed)
import os
print("输出", os.path.getsize(sys.argv[2]) // 1024, "KB")
