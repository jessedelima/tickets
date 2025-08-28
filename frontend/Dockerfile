FROM nginx:alpine

# Copiar arquivos estáticos
COPY . /usr/share/nginx/html/

# Configurar Nginx para SPA
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expor porta
EXPOSE 80

# Nginx já inicia automaticamente