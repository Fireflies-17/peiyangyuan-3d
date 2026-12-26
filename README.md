# 北洋园 · 天津大学北洋园校区三维模型

在浏览器里俯瞰和漫步的校园三维模型。纯静态页面，不需要构建，也不依赖外部 CDN。

## 内容

- 校内 114 栋建筑，其中主楼、郑东图书馆、大通学生中心、体育馆、游泳馆等地标单独建模
- 道路、水系、桥梁、运动场、停车场、约 1.5 万株树木、879 盏路灯
- 按天津经纬度计算的逐时日照，四季植被与夜景灯光
- 12 个预设视点、步行漫游、自动导览、楼号搜索、GLB 导出
- 三档画质，帧率不足时自动降档，手机默认使用「流畅」

## 本地查看

页面使用 ES 模块，不能直接双击打开，需要起一个本地服务器：

```
python -m http.server 8765
```

然后访问 <http://127.0.0.1:8765/>。

## 发布到 GitHub Pages

1. 在 GitHub 新建一个空的公开仓库。
2. 在本目录执行：

   ```
   git init -b main
   git add .
   git commit -m "北洋园校区三维模型"
   git remote add origin https://github.com/<用户名>/<仓库名>.git
   git push -u origin main
   ```

3. 打开仓库的 Settings → Pages，Source 选 **Deploy from a branch**，分支选 `main`、目录选 `/ (root)`，保存。

一两分钟后可在 `https://<用户名>.github.io/<仓库名>/` 访问。所有资源都用相对路径，仓库名可以任意取。

## 目录

| 路径 | 作用 |
| --- | --- |
| `index.html` `style.css` | 页面与界面 |
| `js/main.js` | 场景、相机、交互、后期处理 |
| `js/landmarks.js` | 地标建筑 |
| `js/buildings.js` | 其余建筑的通用生成规则 |
| `js/ground.js` `js/props.js` `js/sky.js` | 地面与标线、植被与车辆、天空与日照 |
| `js/materials.js` | 程序化材质 |
| `js/info.js` | 建筑说明与视点 |
| `data/campus.json` | 整理后的校区数据 |
| `tools/build_data.py` | 由 Overpass 原始数据生成 `campus.json` |
| `vendor/` | three.js 与 N8AO |

## 准确度

- 平面位置与轮廓主要来自 OpenStreetMap，误差约数米；OSM 未收录的十余栋建筑对照公开卫星影像补绘。
- 体育馆高度 23.35 米有公开出处；多数楼高由层数和影像阴影估算。
- 开窗、砖缝、灯光和单株树木由程序生成，表达建筑类型的特征，不是逐窗测绘。
- 碑石与构筑物只表现体量，没有复刻文字和雕刻。

这是个人制作的非官方模型，与天津大学无隶属关系。

## 许可

- 地图数据 © OpenStreetMap 贡献者，`data/campus.json` 依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供
- three.js：MIT，见 `vendor/three/LICENSE`
- N8AO：CC0 1.0，见 `vendor/n8ao/LICENSE`
