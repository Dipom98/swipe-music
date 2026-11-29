FROM node:20-alpine

RUN apk add --no-cache python3 py3-pip ffmpeg curl && \
    python3 -m venv /opt/venv && \
    /opt/venv/bin/pip install --no-cache-dir yt-dlp

ENV PATH="/opt/venv/bin:$PATH"

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY proxy.js ./

EXPOSE 8082

CMD ["node", "proxy.js"]
