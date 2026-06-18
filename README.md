# KFPL Help Center

KFPL 디스코드 서버용 커스텀 문의/티켓 봇입니다. 유저는 문의 패널에서 분야를 선택하고, 봇은 문의자와 운영진 전체가 볼 수 있는 비공개 티켓 채널을 열어줍니다.

## 주요 기능

- 문의 패널 버튼
- 분야 선택 드롭다운
- 문의 제목/내용 입력 모달
- 문의 분야별 분류
- 운영진 역할 전체 티켓 처리
- 비공개 티켓 채널 자동 생성
- 담당하기, 상태 변경, 닫기 버튼
- 특정 역할 대상 한국어/영어/일본어 문의 양식 선택
- 언어 선택 티켓의 한국어/영어/일본어 표시 전환
- 닫힌 티켓 로그 채널 저장
- 유저별 동시 열린 티켓 수 제한

## 설치

```bash
npm install
```

`.env.example`을 참고해서 `.env`를 만듭니다.

```env
DISCORD_TOKEN=봇_토큰
DISCORD_CLIENT_ID=애플리케이션_CLIENT_ID
DISCORD_GUILD_IDS=서버_ID_1,서버_ID_2
DATA_FILE=data/data.json
ENABLE_MESSAGE_CONTENT_INTENT=true
```

닫힌 티켓의 대화 내용까지 로그로 남기려면 Discord Developer Portal에서 Message Content Intent를 켠 뒤 `ENABLE_MESSAGE_CONTENT_INTENT=true`로 설정하세요.

## 명령어 등록

봇이 서버에 먼저 초대되어 있어야 합니다. 초대 링크는 아래 명령어로 출력할 수 있습니다.

```bash
npm run invite
```

두 서버 모두에서 초대 링크를 열어 봇을 설치한 뒤 명령어를 등록합니다.

초대 권한에는 채널 관리, 채널 보기, 메시지 보내기, 메시지 기록 보기, 파일 첨부, 임베드 링크가 포함되어야 합니다. 로그 채널을 비공개로 만들었다면 `KFPL Help Center` 봇 역할이 그 채널을 볼 수 있고 메시지/파일 첨부를 할 수 있게 허용해주세요.

```bash
npm run deploy:commands
```

개발 중에는 `DISCORD_GUILD_IDS`를 넣는 것을 권장합니다. 서버 명령어는 거의 즉시 반영됩니다. 여러 서버에 등록하려면 쉼표로 구분합니다.

## 실행

```bash
npm start
```

## 초기 설정 순서

1. 운영진 역할을 설정합니다.

```text
/ticket-config staff_role:@운영진
```

2. 선택 사항으로 총괄 역할, 외국어 양식 선택 역할, 티켓 카테고리, 로그 채널, 동시 열린 티켓 제한을 설정합니다.

```text
/ticket-config manager_role:@총괄 english_role:@Foreign ticket_category:문의 log_channel:#문의-로그 max_open:2
```

3. 문의 분야를 만듭니다.

```text
/field-create name:경기 일정 문의
/field-create name:규정/판정 문의
/field-create name:신고 접수
/field-create name:건의사항
```

4. 문의 패널을 보냅니다.

```text
/ticket-panel channel:#문의하기
```

## 운영 흐름

```text
유저가 문의하기 클릭
→ 문의 분야 선택
→ 외국어 역할 보유자는 한국어/English/日本語 작성 언어 선택
→ 제목/내용 작성
→ 봇이 비공개 티켓 채널 생성
→ 운영진 역할 전체에게 채널 접근 권한 부여
→ 운영진이 담당하기 클릭 또는 첫 답변 작성
→ 담당자가 티켓에 표시됨
→ 운영진이 상태 변경 또는 답변
→ 닫기 클릭
→ 로그 채널에 transcript 파일 첨부
```

## 문의 작성 방식

유저는 문의 내용 칸에 양식을 직접 작성하지 않고, 아래 입력칸을 각각 작성합니다.

```text
디스코드 닉네임
EA ID
문의 제목
문의 내용
```

문의 창 제목에는 선택한 문의 분야가 표시되고, 모든 입력칸은 빈칸으로 표시됩니다. EA ID도 필수 입력칸입니다.

`/ticket-config english_role:@역할`로 지정된 역할을 가진 유저는 분야 선택 후 한국어/English/日本語 버튼을 볼 수 있습니다. 옵션 이름은 기존 호환을 위해 `english_role`로 유지하지만, 실제로는 외국어 양식 선택 역할로 사용됩니다. English나 日本語를 선택하면 해당 언어 입력칸이 표시되고, 생성된 티켓에도 언어 전환 버튼이 표시됩니다.

```text
Discord Username
EA ID
Inquiry Title
Inquiry Details
```

```text
Discordニックネーム
EA ID
お問い合わせタイトル
お問い合わせ内容
```

`신고 접수 / Report` 문의 분야는 별도 입력칸을 사용합니다.

```text
본인 디스코드 ID
피신고자 디스코드 ID
상황 설명
징계 부여 여부 : (예시 : 원합니다. 원하지 않습니다.)
```

일본어로 선택하면 아래 입력칸이 표시됩니다.

```text
ご自身のDiscord ID
通報対象者のDiscord ID
状況説明
処分を希望しますか（例：希望します。希望しません。）
```

## 로그 보존

티켓을 닫으면 봇은 채널 삭제 전에 transcript를 먼저 문의 로그 채널에 `.txt` 파일로 첨부합니다.
Transcript 안의 메시지 기록 시간은 KST 기준으로 저장됩니다.

```text
#문의-로그
└─ ticket-번호.txt
```

`/ticket-config log_channel:#문의-로그` 설정이 없거나, 봇이 해당 채널에 메시지 전송/파일 첨부를 할 수 없으면 티켓을 닫지 않고 채널도 삭제하지 않습니다.

두 개 이상의 서버에서 봇을 사용하더라도 서버별 설정과 문의 분야는 서로 분리됩니다.

## 권한 구조

티켓 채널을 볼 수 있는 대상:

- 문의한 유저
- 운영진 역할로 설정된 역할
- 총괄 역할로 설정된 역할
- 관리자 권한 보유자
- 봇
