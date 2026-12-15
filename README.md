# 문도 피구 서버

이 서버를 띄우면 로그인이나 초대 없이 링크만 있으면 누구나 1:1로 대전할 수 있어요.
서버 하나가 게임 페이지도 보여 주고, 실시간 대전도 중계해요.

```
server.js          서버 (페이지 제공 + 실시간 중계, /ws)
public/index.html  게임 페이지
```

## 1. 내 컴퓨터에서 바로 열기 (가장 빠름)

Node.js 18 이상이 필요해요. https://nodejs.org 에서 설치하세요.

```bash
npm install
npm start
```

브라우저에서 http://localhost:8080 을 열면 돼요.
같은 와이파이를 쓰는 사람은 `http://내컴퓨터IP:8080` 으로 들어올 수 있어요.

### 밖에 있는 친구도 들어오게 하기

Cloudflare Tunnel을 쓰면 가입 없이 바로 공개 주소가 생겨요.

```bash
# cloudflared 설치: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
cloudflared tunnel --url http://localhost:8080
```

터미널에 `https://어쩌고.trycloudflare.com` 주소가 나와요. 그 주소를 친구에게 보내면 돼요.
이 방법은 내 컴퓨터와 터미널이 켜져 있는 동안만 열려 있어요.

## 2. 항상 켜 두기 (클라우드에 올리기)

이 폴더를 GitHub 저장소에 올린 다음, 아래 서비스 중 하나에 연결하세요.

- **Render**: New → Web Service → 저장소 선택
  - Build Command: `npm install`
  - Start Command: `npm start`
- **Railway / Fly.io**: 저장소를 연결하면 `Dockerfile` 이나 `npm start` 를 알아서 써요.

서버가 쓸 포트는 환경 변수 `PORT` 로 받아요. 대부분의 서비스가 이 값을 알아서 넣어 줘요.
이 서버는 WebSocket을 지원하는 서비스여야 해요. 위 세 곳은 모두 지원해요.
무료 요금제는 한동안 아무도 안 쓰면 잠들 수 있어요. 그러면 처음 접속할 때 몇십 초 걸려요.

## 놀이 방법

1. 한 사람이 **방 만들기**를 눌러요.
2. 방을 만든 사람이 **초대 링크 복사**를 눌러 링크를 보내요. 4자리 코드만 알려 줘도 돼요.
3. 친구가 링크로 들어오면 코드가 미리 채워져 있어요. **코드로 참가**를 누르면 돼요. 로비의 '지금 열린 방' 목록에서 골라도 돼요.
4. 둘 다 **준비 완료**를 누르면 시작해요. 세 번째로 들어온 사람은 관전해요.

## 알아 둘 점

- 맞았는지는 맞는 사람의 브라우저가 판정해요. 친구끼리 즐기는 용도로 만든 거라, 작정하고 조작하는 사람까지 막지는 못해요.
- 서버는 상태를 저장하지 않아요. 다시 시작하면 열려 있던 방이 모두 사라져요.
- 한 사람이 보낼 수 있는 메시지는 초당 약 60개, 메시지 하나는 8KB로 제한돼 있어요.
