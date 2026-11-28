require('dotenv').config();
const express=require('express'),cors=require('cors'),helmet=require('helmet'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),rateLimit=require('express-rate-limit'),{Pool}=require('pg');
const app=express(),pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSL==='true'?{rejectUnauthorized:true}:undefined});
app.use(helmet());app.use(cors({origin:(process.env.ALLOWED_ORIGINS||'http://localhost:8080').split(',')}));app.use(express.json({limit:'1mb'}));
app.get('/', (_req, res) => {
  res.json({
    service: 'VervaHire API',
    status: 'running'
  });
});
const authLimit=rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:true,legacyHeaders:false});
const tokenFor=u=>jwt.sign({sub:u.id,email:u.email,role:u.role},process.env.JWT_SECRET,{expiresIn:'2h',issuer:'vervahire',audience:'vervahire-web'});
function auth(req,res,next){try{const t=(req.headers.authorization||'').replace(/^Bearer /,'');if(!t||t===req.headers.authorization)throw Error();req.user=jwt.verify(t,process.env.JWT_SECRET,{issuer:'vervahire',audience:'vervahire-web'});next()}catch{return res.status(401).json({error:'Sign in required'})}}
app.get('/api/health',async(_req,res)=>{
  try {
    const result = await pool.query(
      'SELECT current_database(), current_user, inet_server_port()'
    );

    res.json({
      status: 'ok',
      database: 'connected',
      details: result.rows[0]
    });
  } catch(e) {
    console.error('DATABASE CONNECTION ERROR:', e.message);
    res.status(503).json({
      status: 'unavailable',
      database: 'disconnected',
      error: e.message
    });
  }
});
app.post('/api/auth/register',authLimit,async(req,res)=>{const {fullName,email,password,role,companyName}=req.body||{};if(typeof fullName!=='string'||fullName.trim().length<2||typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<10||password.length>72||!['candidate','recruiter'].includes(role)||(role==='recruiter'&&(typeof companyName!=='string'||companyName.trim().length<2)))return res.status(400).json({error:'Enter valid registration details. Password must be at least 10 characters.'});const c=await pool.connect();try{await c.query('BEGIN');const hash=await bcrypt.hash(password,12);let companyId=null;if(role==='recruiter'){const co=await c.query('INSERT INTO companies(name) VALUES($1) RETURNING id',[companyName.trim()]);companyId=co.rows[0].id}const q=await c.query('INSERT INTO users(full_name,email,password_hash,role) VALUES($1,lower($2),$3,$4) RETURNING id,full_name,email,role',[fullName.trim(),email,hash,role]);const u=q.rows[0];if(role==='candidate')await c.query('INSERT INTO candidate_profiles(user_id) VALUES($1)',[u.id]);else await c.query('INSERT INTO recruiter_profiles(user_id,company_id) VALUES($1,$2)',[u.id,companyId]);await c.query('COMMIT');res.status(201).json({accessToken:tokenFor(u),user:{id:u.id,fullName:u.full_name,email:u.email,role:u.role}})}catch(e){await c.query('ROLLBACK');res.status(e.code==='23505'?409:500).json({error:e.code==='23505'?'Email already registered':'Registration failed'})}finally{c.release()}});
app.post('/api/auth/login',authLimit,async(req,res)=>{const {email,password}=req.body||{};if(typeof email!=='string'||typeof password!=='string')return res.status(400).json({error:'Email and password are required'});try{const q=await pool.query('SELECT id,full_name,email,role,password_hash FROM users WHERE email=lower($1)',[email]);const u=q.rows[0];if(!u||!(await bcrypt.compare(password,u.password_hash)))return res.status(401).json({error:'Email or password is incorrect'});res.json({accessToken:tokenFor(u),user:{id:u.id,fullName:u.full_name,email:u.email,role:u.role}})}catch{res.status(500).json({error:'Login failed'})}});
app.get('/api/auth/me',auth,async(req,res)=>{const q=await pool.query('SELECT id,full_name,email,role,created_at FROM users WHERE id=$1',[req.user.sub]);if(!q.rowCount)return res.status(404).json({error:'Account not found'});const u=q.rows[0];res.json({user:{id:u.id,fullName:u.full_name,email:u.email,role:u.role,createdAt:u.created_at}})});
app.use((err,_req,res,_next)=>{console.error(err);res.status(500).json({error:'Unexpected server error'})});
const port=process.env.PORT||4000;app.listen(port,()=>console.log(`VervaHire API listening on ${port}`));
