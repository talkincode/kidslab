# data-studio 知识断言

## 适用范围
- 课件用四组选项、20 张模拟选票和一组按分钟记录的收视数据，帮助小学三至六年级学习者练习计数、读图、图表选择和算术平均数。
- 图表用于说明基础用途，不讨论抽样偏差、统计推断、加权平均数、坐标轴截断或真实媒体收视率的采集方法。

## 知识断言
- [F1] 条形图用长度表示各类别的数量，适合比较不同类别；课件中的台歌名称属于没有数值顺序的分类数据。[S1][S2]
- [F2] 折线图按顺序连接数据点，能显示数据随时间发生的变化趋势。[S2]
- [F3] 扇形图把一个整体分成若干扇区，各扇区表示相应类别占整体的比例，所有类别的相对频数合计为 1，也就是 100%。[S1][S3]
- [F4] 一组数的算术平均数等于这些数的总和除以数据个数；课件中的 8、6、4、2 总和为 20，平均数为 20 ÷ 4 = 5。[S4]

## 来源
- [S1] OpenStax, *Introductory Statistics 2e*, Chapter 2 Introduction, statistical graphs for comparison and the listed graph types, https://openstax.org/books/introductory-statistics-2e/pages/2-introduction
- [S2] OpenStax, *Introductory Statistics 2e*, “Stem-and-Leaf Graphs (Stemplots), Line Graphs, and Bar Graphs”, line graphs and bar graphs, https://openstax.org/books/introductory-statistics-2e/pages/2-1-stem-and-leaf-graphs-stemplots-line-graphs-and-bar-graphs
- [S3] OpenStax, *Introductory Statistics 2e*, “Frequency, Frequency Tables, and Levels of Measurement”, categorical data and relative frequencies summing to 1, https://openstax.org/books/introductory-statistics-2e/pages/1-3-frequency-frequency-tables-and-levels-of-measurement
- [S4] OpenStax, *Introductory Statistics 2e*, “Measures of the Center of the Data”, arithmetic mean as the sum divided by the number of values, https://openstax.org/books/introductory-statistics-2e/pages/2-5-measures-of-the-center-of-the-data

## 3D 翻新

- 全屏 Three.js 演播室：观众逐张投票，舞台条形图随计票升高；第二场按问题切换条形、折线、扇形；第三场读取最多、总数和平均数。内置五步「这是什么 / 怎么玩」演示。
- 大屏幕的正字计票与当前已记票数实时同步：第一场开始时不画任何笔画，每记一票增加一笔并更新数字；第二、三场显示全部 20 票的最终计票。更新时只重绘原有的大屏幕贴图。
