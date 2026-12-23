# 🏥 MediTrack — Healthcare Management System

A full-stack healthcare management application built with **ASP.NET Core 8 Web API**, **Entity Framework Core**, **MS SQL Server**, and a responsive **HTML/CSS/JavaScript** dashboard served directly from `wwwroot`.

🔗 **Live Demo:** [meditrack.tryasp.net](http://meditrack.tryasp.net/)

---

## ✨ Key Features

- **JWT Authentication & Security:** User registration and login with BCrypt password hashing and Bearer token authorization stored in `localStorage`.
- **Interactive Dashboard UI:** Responsive single-page healthcare workspace with live record statistics, search, loading states, toast notifications, and delete confirmations.
- **Doctors Management:** Create, view, search, and delete doctor records.
- **Patients Management:** Full CRUD support (create, read, update, delete) for patient records.
- **Clean Architecture:** Layered backend using Controllers, Services, Repositories, DTOs, and AutoMapper.
- **API Documentation:** Built-in Swagger / OpenAPI 3.0 UI for testing all endpoints.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | C#, ASP.NET Core 8 Web API, Entity Framework Core, AutoMapper |
| **Database** | Microsoft SQL Server |
| **Authentication** | JWT (JSON Web Tokens), BCrypt.Net |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (served via `wwwroot`) |
| **API Docs & Hosting** | Swagger / OpenAPI, MonsterASP.net |

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/Auth/register` | Register a new user |
| `POST` | `/api/Auth/login` | Authenticate and receive a JWT token |

### Doctors
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/Doctors` | Retrieve all doctors |
| `GET` | `/api/Doctors/{id}` | Retrieve a doctor by ID |
| `POST` | `/api/Doctors` | Add a new doctor |
| `DELETE` | `/api/Doctors/{id}` | Delete a doctor |

### Patients
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/Patients` | Retrieve all patients |
| `GET` | `/api/Patients/{id}` | Retrieve a patient by ID |
| `POST` | `/api/Patients` | Add a new patient |
| `PUT` | `/api/Patients/{id}` | Update an existing patient |
| `DELETE` | `/api/Patients/{id}` | Delete a patient |

---

## 🚀 Run Locally

1. **Clone the repository**
   ```bash
   git clone [https://github.com/jharishav99/MediTrack.git](https://github.com/jharishav99/MediTrack.git)
   cd MediTrack/MediTrack.API
   ```

2. **Configure the database**
   Update `ConnectionStrings:DefaultConnection` in `appsettings.json` with your local SQL Server instance.

3. **Run the application**
   ```bash
   dotnet run
   ```

4. **Open in your browser**
   - **Web Dashboard:** `http://localhost:5057`
   - **Swagger UI:** `http://localhost:5057/swagger`

---

## 👨‍💻 Author

**Rishav Jha**  
- Portfolio: [rishavjha.com.np](https://www.rishavjha.com.np)  
- GitHub: [@jharishav99](https://github.com/jharishav99)
