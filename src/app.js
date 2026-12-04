const express = require('express');
const cors = require('cors');
const path = require('path');
const routes = require('./routes');
const { errorHandler, naoEncontrado } = require('./middlewares/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/status', (req, res) => {
    res.json({ mensagem: 'API CDFAM funcionando!' });
});
app.use('/api', routes);

app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(naoEncontrado);
app.use(errorHandler);

module.exports = app;