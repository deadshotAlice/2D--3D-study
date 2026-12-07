
### 问题喵：
1.aside卡片很诡异喵，F12会跟什么别的东西重合？<br>
2.3D进场的鼠标滚动方向很诡异，为什么？<br>
3.2D和3D不能同步，很难受喵，scene.js说用gsap进行了调整？调整了个寂寞喵。<br>
4.这段gpt写的学习代码有一定的问题：
### 解读喵：

#### content.js：
无聊的小内容喵。<br>

#### scene.js：
1.createRadialGradient:控制颜色变化角度。<br>
两个addColorStop对于颜色渐变开始与结束。<br>
后面要按位置涂色。<br>
```JavaScript
  const bg = ctx.createLinearGradient(0, 0, 900, 1100);
  bg.addColorStop(0, "#171a2a");
  bg.addColorStop(1, "#0b0e18");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 900, 1100);
```
2.cameraState与cameraTarget:<br>
利用gsap动画，控制它从State摔到Target。<br>

#### main.js：

#### html结构
封面上下->顶栏（main.js控制细节）->2D/3D展厅<br>