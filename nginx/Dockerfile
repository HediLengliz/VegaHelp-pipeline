FROM nginx:1.27-alpine

RUN apk add --no-cache openssl \
 && mkdir -p /etc/nginx/ssl \
 && openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
      -keyout /etc/nginx/ssl/vegaops.key \
      -out /etc/nginx/ssl/vegaops.crt \
      -subj "/C=US/ST=Dev/L=Local/O=VegaOps/CN=localhost"

COPY nginx.conf /etc/nginx/conf.d/default.conf
