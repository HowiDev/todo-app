// server.js - Node.js Backend voor Todo E-mail Notificaties met Gmail SMTP
// 
// INSTALLATIE:
// 1. Maak een nieuwe folder en kopieer dit bestand naar server.js
// 2. Installeer dependencies: npm install express nodemailer node-cron dotenv cors
// 3. Maak een .env bestand (zie hieronder)
// 4. Start server: node server.js

const express = require('express');
const nodemailer = require('nodemailer');
const cron = require('node-cron');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory database (vervang later door echte database)
let tasks = [];
let userEmail = '';

// Gmail SMTP configuratie
const transporter = nodemailer.createTransport({
  service: 'gmail',
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // true voor 465, false voor andere poorten
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD // App-specifiek wachtwoord!
  }
});

// Test e-mail configuratie bij opstarten
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Gmail SMTP configuratie fout:', error);
  } else {
    console.log('✅ Gmail SMTP server is klaar om e-mails te versturen');
  }
});

// API Endpoints

// Haal alle taken op
app.get('/api/tasks', (req, res) => {
  res.json(tasks);
});

// Voeg een taak toe
app.post('/api/tasks', (req, res) => {
  const { subject, dueDate } = req.body;
  const newTask = {
    id: Date.now(),
    subject,
    dueDate,
    completed: false,
    createdAt: new Date().toISOString()
  };
  tasks.push(newTask);
  res.status(201).json(newTask);
});

// Update een taak
app.put('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const { completed } = req.body;
  const taskIndex = tasks.findIndex(t => t.id === parseInt(id));
  
  if (taskIndex !== -1) {
    tasks[taskIndex].completed = completed;
    res.json(tasks[taskIndex]);
  } else {
    res.status(404).json({ error: 'Taak niet gevonden' });
  }
});

// Verwijder een taak
app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  tasks = tasks.filter(t => t.id !== parseInt(id));
  res.json({ message: 'Taak verwijderd' });
});

// Sla e-mailadres op
app.post('/api/email', (req, res) => {
  const { email } = req.body;
  userEmail = email;
  res.json({ message: 'E-mailadres opgeslagen', email: userEmail });
});

// Haal e-mailadres op
app.get('/api/email', (req, res) => {
  res.json({ email: userEmail });
});

// Verstuur test e-mail
app.post('/api/send-test-email', async (req, res) => {
  if (!userEmail) {
    return res.status(400).json({ error: 'Geen e-mailadres ingesteld' });
  }
  
  try {
    await sendDailyEmail();
    res.json({ message: 'Test e-mail verzonden!' });
  } catch (error) {
    console.error('Fout bij verzenden test e-mail:', error);
    res.status(500).json({ error: 'Fout bij verzenden e-mail' });
  }
});

// Functie om dagelijkse e-mail te versturen
async function sendDailyEmail() {
  if (!userEmail || tasks.length === 0) {
    console.log('Geen e-mailadres of taken om te versturen');
    return;
  }

  const today = new Date().toISOString().split('T')[0];
  
  // Filter taken
  const todayTasks = tasks.filter(task => 
    task.dueDate === today && !task.completed
  );
  
  const upcomingTasks = tasks.filter(task => 
    task.dueDate > today && !task.completed
  ).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  const overdueTasks = tasks.filter(task => 
    task.dueDate < today && !task.completed
  );

  // HTML e-mail samenstellen
  const emailHTML = generateEmailHTML(todayTasks, upcomingTasks, overdueTasks);

  const mailOptions = {
    from: `"Mijn Todo App" <${process.env.GMAIL_USER}>`,
    to: userEmail,
    subject: `📋 Je Todo's voor ${formatDate(today)}`,
    html: emailHTML
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ E-mail verzonden:', info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Fout bij verzenden e-mail:', error);
    throw error;
  }
}

// Genereer HTML voor e-mail
function generateEmailHTML(todayTasks, upcomingTasks, overdueTasks) {
  const today = new Date();
  const dateStr = formatDate(today.toISOString().split('T')[0]);

  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
        .content { background: #f9f9f9; padding: 20px; }
        .section { background: white; padding: 20px; margin-bottom: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .section-title { font-size: 18px; font-weight: bold; margin-bottom: 15px; color: #667eea; }
        .task { padding: 12px; margin-bottom: 10px; background: #f8f9fa; border-left: 4px solid #667eea; border-radius: 4px; }
        .task.overdue { border-left-color: #dc3545; background: #fff5f5; }
        .task-subject { font-weight: bold; margin-bottom: 5px; }
        .task-date { color: #666; font-size: 14px; }
        .no-tasks { color: #999; font-style: italic; }
        .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
        .emoji { font-size: 24px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📋 Je Todo Lijst</h1>
          <p>${dateStr}</p>
        </div>
        <div class="content">
  `;

  // Achterstallige taken
  if (overdueTasks.length > 0) {
    html += `
      <div class="section">
        <div class="section-title">⚠️ Achterstallig (${overdueTasks.length})</div>
    `;
    overdueTasks.forEach(task => {
      html += `
        <div class="task overdue">
          <div class="task-subject">${task.subject}</div>
          <div class="task-date">📅 ${formatDate(task.dueDate)}</div>
        </div>
      `;
    });
    html += `</div>`;
  }

  // Vandaag
  html += `
    <div class="section">
      <div class="section-title">🎯 Vandaag (${todayTasks.length})</div>
  `;
  
  if (todayTasks.length === 0) {
    html += `<div class="no-tasks">Geen taken voor vandaag! 🎉</div>`;
  } else {
    todayTasks.forEach(task => {
      html += `
        <div class="task">
          <div class="task-subject">${task.subject}</div>
          <div class="task-date">📅 Vandaag</div>
        </div>
      `;
    });
  }
  html += `</div>`;

  // Binnenkort
  if (upcomingTasks.length > 0) {
    html += `
      <div class="section">
        <div class="section-title">📅 Binnenkort (${upcomingTasks.length})</div>
    `;
    upcomingTasks.slice(0, 5).forEach(task => {
      html += `
        <div class="task">
          <div class="task-subject">${task.subject}</div>
          <div class="task-date">📅 ${formatDate(task.dueDate)}</div>
        </div>
      `;
    });
    
    if (upcomingTasks.length > 5) {
      html += `<div class="no-tasks">En nog ${upcomingTasks.length - 5} meer...</div>`;
    }
    
    html += `</div>`;
  }

  html += `
        </div>
        <div class="footer">
          <p>💡 Deze e-mail is automatisch verzonden door je Todo App</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return html;
}

// Formatteer datum
function formatDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('nl-BE', { 
    weekday: 'long', 
    day: 'numeric', 
    month: 'long',
    year: 'numeric'
  });
}

// Cron job - Elke dag om 8:00 uur
cron.schedule('0 8 * * *', () => {
  console.log('🕐 Dagelijkse e-mail wordt verzonden...');
  sendDailyEmail();
}, {
  timezone: "Europe/Brussels"
});

// Start server
app.listen(PORT, () => {
  console.log(`
  🚀 Todo Backend draait op http://localhost:${PORT}
  
  📧 E-mail notificaties worden verzonden elke dag om 8:00
  ⏰ Timezone: Europe/Brussels
  
  🔧 Endpoints:
     GET    /api/tasks
     POST   /api/tasks
     PUT    /api/tasks/:id
     DELETE /api/tasks/:id
     GET    /api/email
     POST   /api/email
     POST   /api/send-test-email
  `);
});