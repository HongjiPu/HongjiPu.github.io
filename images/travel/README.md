# 旅行照片 / Travel photos

每个地点一个文件夹，文件夹名 = `_data/travel.yml` 里那个地点的 `id`：

    images/travel/cairo/pyramids.jpg
    images/travel/cairo/nile.jpg

然后在 `_data/travel.yml` 对应地点下面写：

    photos:
      - src: /images/travel/cairo/pyramids.jpg
        caption: "Giza, at dawn"
      - src: /images/travel/cairo/nile.jpg

- 第一张是卡片顶部的大图（按 4:3 裁切），其余在下方排成缩略图，点开是全屏大图
- 建议长边 1600–2000px、JPG、单张 500 KB 以内（GitHub Pages 有流量额度）
- 文件名用英文小写和连字符，不要空格和括号
