# last-train-horror
막차는 이미 떠났다 - playable pixel-art horror demo using Pixelcore

## 첫 구간 스모크 테스트

Node.js 20 이상과 WebGL2가 필요합니다. Linux에서는 Mesa EGL을 사용합니다.
게임이 Pixelcore를 불러올 수 있도록 `cdn.jsdelivr.net`에 연결할 수 있어야 합니다.

```sh
npm ci
npx playwright install --only-shell chromium
npm test
```

테스트가 임시 로컬 서버를 열고 Chromium에서 **게임 시작**을 누릅니다.
방향키로 이동하며 퓨즈 2개일 때 배전반에서 **E**를 눌러 부족 안내를 확인합니다.
마지막 퓨즈를 모아 배전반으로 돌아와 전원을 복구하고 오른쪽 출구로 탈출하면 통과합니다.
