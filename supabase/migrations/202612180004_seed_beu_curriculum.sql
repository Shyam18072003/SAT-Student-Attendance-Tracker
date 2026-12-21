-- Complete idempotent BEU PYQ catalog seed: university, 38 colleges, 7 branches,
-- semesters 1-8, and starter core-subject lists for every branch/semester.
-- Subject names are a starter catalog; verify and adjust them against the current
-- official BEU curriculum before treating this list as regulation-specific.

insert into public.pyq_universities (name, sort_order)
values ('Bihar Engineering University (BEU), Patna', 1)
on conflict (name) do nothing;

insert into public.pyq_colleges (university_id, name, sort_order)
select uni.id, colleges.name, colleges.sort_order
from public.pyq_universities as uni
cross join (values
  ('Government Engineering College, Kishanganj', 1),
  ('Bhagalpur College of Engineering (BCE), Bhagalpur', 2),
  ('Muzaffarpur Institute of Technology (MIT), Muzaffarpur', 3),
  ('Gaya College of Engineering (GCE), Gaya', 4),
  ('Darbhanga College of Engineering (DCE), Darbhanga', 5),
  ('Motihari College of Engineering (MCE), Motihari', 6),
  ('Nalanda College of Engineering (NCE), Chandi', 7),
  ('Loknayak Jai Prakash Institute of Technology (LNJPIT), Chhapra', 8),
  ('Bakhtiyarpur College of Engineering (BCE), Patna', 9),
  ('Sitamarhi Institute of Technology (SIT), Sitamarhi', 10),
  ('Katihar Engineering College (KEC), Katihar', 11),
  ('Supaul College of Engineering (SCE), Supaul', 12),
  ('Saharsa College of Engineering (SCE), Saharsa', 13),
  ('Purnea College of Engineering (PCE), Purnea', 14),
  ('Government Engineering College, Banka', 15),
  ('Government Engineering College, Vaishali', 16),
  ('Government Engineering College, Jamui', 17),
  ('Government Engineering College, Arwal', 18),
  ('Government Engineering College, Aurangabad', 19),
  ('Government Engineering College, Bhojpur', 20),
  ('Government Engineering College, Buxar', 21),
  ('Government Engineering College, Gopalganj', 22),
  ('Government Engineering College, Jehanabad', 23),
  ('Government Engineering College, Kaimur', 24),
  ('Government Engineering College, Khagaria', 25),
  ('Government Engineering College, Lakhisarai', 26),
  ('Government Engineering College, Madhubani', 27),
  ('Government Engineering College, Munger', 28),
  ('Government Engineering College, Nawada', 29),
  ('Government Engineering College, Sheikhpura', 30),
  ('Government Engineering College, Sheohar', 31),
  ('Government Engineering College, Siwan', 32),
  ('Government Engineering College, West Champaran', 33),
  ('Government Engineering College, Araria', 34),
  ('Government Engineering College, Samastipur', 35),
  ('B. P. Mandal College of Engineering, Madhepura', 36),
  ('Rashtrakavi Ramdhari Singh Dinkar College of Engineering, Begusarai', 37),
  ('Shershah Engineering College, Sasaram', 38)
) as colleges(name, sort_order)
where uni.name = 'Bihar Engineering University (BEU), Patna'
  and not exists (
    select 1 from public.pyq_colleges as existing
    where existing.university_id = uni.id and existing.name = colleges.name
  );

insert into public.pyq_branches (college_id, name, sort_order)
select colleges.id, branches.name, branches.sort_order
from public.pyq_colleges as colleges
join public.pyq_universities as uni on uni.id = colleges.university_id
cross join (values
  ('Computer Science & Engineering (CSE)', 1),
  ('CSE (AI & Machine Learning)', 2),
  ('CSE (Data Science)', 3),
  ('Electronics & Communication Engineering (ECE)', 4),
  ('Electrical Engineering (EE)', 5),
  ('Mechanical Engineering (ME)', 6),
  ('Civil Engineering (CE)', 7)
) as branches(name, sort_order)
where uni.name = 'Bihar Engineering University (BEU), Patna'
  and not exists (
    select 1 from public.pyq_branches as existing
    where existing.college_id = colleges.id and existing.name = branches.name
  );

insert into public.pyq_semesters (branch_id, name, sort_order)
select branches.id, semesters.name, semesters.sort_order
from public.pyq_branches as branches
join public.pyq_colleges as colleges on colleges.id = branches.college_id
join public.pyq_universities as uni on uni.id = colleges.university_id
cross join (values
  ('Semester 1', 1), ('Semester 2', 2), ('Semester 3', 3), ('Semester 4', 4),
  ('Semester 5', 5), ('Semester 6', 6), ('Semester 7', 7), ('Semester 8', 8)
) as semesters(name, sort_order)
where uni.name = 'Bihar Engineering University (BEU), Patna'
  and not exists (
    select 1 from public.pyq_semesters as existing
    where existing.branch_id = branches.id and existing.name = semesters.name
  );

with curriculum(branch_name, semester_number, subjects) as (
  values
  ('Computer Science & Engineering (CSE)', 1, array['Engineering Mathematics I', 'Engineering Physics', 'Basic Electrical Engineering', 'Programming for Problem Solving', 'Engineering Graphics and Design']::text[]),
  ('Computer Science & Engineering (CSE)', 2, array['Engineering Mathematics II', 'Engineering Chemistry', 'Basic Electronics Engineering', 'Workshop and Manufacturing Practice', 'Communication Skills']::text[]),
  ('Computer Science & Engineering (CSE)', 3, array['Discrete Mathematics', 'Data Structures', 'Digital Logic Design', 'Object-Oriented Programming', 'Computer Organization and Architecture']::text[]),
  ('Computer Science & Engineering (CSE)', 4, array['Theory of Computation', 'Design and Analysis of Algorithms', 'Database Management Systems', 'Operating Systems', 'Microprocessors and Microcontrollers']::text[]),
  ('Computer Science & Engineering (CSE)', 5, array['Computer Networks', 'Software Engineering', 'Compiler Design', 'Web Technology', 'Artificial Intelligence']::text[]),
  ('Computer Science & Engineering (CSE)', 6, array['Machine Learning', 'Distributed Systems', 'Information Security', 'Cloud Computing', 'Internet of Things']::text[]),
  ('Computer Science & Engineering (CSE)', 7, array['Advanced Database Systems', 'Mobile Application Development', 'Big Data Analytics', 'Professional Elective I', 'Project I']::text[]),
  ('Computer Science & Engineering (CSE)', 8, array['Professional Elective II', 'Professional Elective III', 'Entrepreneurship and Management', 'Project II', 'Seminar']::text[]),

  ('CSE (AI & Machine Learning)', 1, array['Engineering Mathematics I', 'Engineering Physics', 'Basic Electrical Engineering', 'Programming for Problem Solving', 'Engineering Graphics and Design']::text[]),
  ('CSE (AI & Machine Learning)', 2, array['Engineering Mathematics II', 'Engineering Chemistry', 'Basic Electronics Engineering', 'Workshop and Manufacturing Practice', 'Communication Skills']::text[]),
  ('CSE (AI & Machine Learning)', 3, array['Discrete Mathematics', 'Data Structures', 'Digital Logic Design', 'Object-Oriented Programming', 'Linear Algebra for AI']::text[]),
  ('CSE (AI & Machine Learning)', 4, array['Probability and Statistics', 'Design and Analysis of Algorithms', 'Database Management Systems', 'Operating Systems', 'Foundations of Artificial Intelligence']::text[]),
  ('CSE (AI & Machine Learning)', 5, array['Computer Networks', 'Machine Learning', 'Deep Learning', 'Data Engineering', 'Optimization Techniques']::text[]),
  ('CSE (AI & Machine Learning)', 6, array['Natural Language Processing', 'Computer Vision', 'Reinforcement Learning', 'Cloud Computing for AI', 'Responsible AI and Ethics']::text[]),
  ('CSE (AI & Machine Learning)', 7, array['Generative AI', 'MLOps', 'Big Data Analytics', 'Professional Elective I', 'Project I']::text[]),
  ('CSE (AI & Machine Learning)', 8, array['Professional Elective II', 'Professional Elective III', 'Entrepreneurship and Management', 'Project II', 'Seminar']::text[]),

  ('CSE (Data Science)', 1, array['Engineering Mathematics I', 'Engineering Physics', 'Basic Electrical Engineering', 'Programming for Problem Solving', 'Engineering Graphics and Design']::text[]),
  ('CSE (Data Science)', 2, array['Engineering Mathematics II', 'Engineering Chemistry', 'Basic Electronics Engineering', 'Workshop and Manufacturing Practice', 'Communication Skills']::text[]),
  ('CSE (Data Science)', 3, array['Discrete Mathematics', 'Data Structures', 'Digital Logic Design', 'Object-Oriented Programming', 'Probability and Statistics']::text[]),
  ('CSE (Data Science)', 4, array['Linear Algebra', 'Design and Analysis of Algorithms', 'Database Management Systems', 'Operating Systems', 'Data Visualization']::text[]),
  ('CSE (Data Science)', 5, array['Computer Networks', 'Data Mining', 'Machine Learning', 'Big Data Technologies', 'Data Warehousing']::text[]),
  ('CSE (Data Science)', 6, array['Time Series Analysis', 'Deep Learning', 'Distributed Data Systems', 'Cloud Computing', 'Business Analytics']::text[]),
  ('CSE (Data Science)', 7, array['Natural Language Processing', 'Data Engineering', 'Information Retrieval', 'Professional Elective I', 'Project I']::text[]),
  ('CSE (Data Science)', 8, array['Professional Elective II', 'Professional Elective III', 'Entrepreneurship and Management', 'Project II', 'Seminar']::text[]),

  ('Electronics & Communication Engineering (ECE)', 1, array['Engineering Mathematics I', 'Engineering Physics', 'Basic Electrical Engineering', 'Programming for Problem Solving', 'Engineering Graphics and Design']::text[]),
  ('Electronics & Communication Engineering (ECE)', 2, array['Engineering Mathematics II', 'Engineering Chemistry', 'Basic Electronics Engineering', 'Workshop and Manufacturing Practice', 'Communication Skills']::text[]),
  ('Electronics & Communication Engineering (ECE)', 3, array['Engineering Mathematics III', 'Network Theory', 'Electronic Devices and Circuits', 'Digital System Design', 'Signals and Systems']::text[]),
  ('Electronics & Communication Engineering (ECE)', 4, array['Electromagnetic Field Theory', 'Analog Electronic Circuits', 'Microprocessors and Microcontrollers', 'Probability and Random Processes', 'Control Systems']::text[]),
  ('Electronics & Communication Engineering (ECE)', 5, array['Digital Signal Processing', 'Analog Communication', 'VLSI Design', 'Antenna and Wave Propagation', 'Electronic Measurement and Instrumentation']::text[]),
  ('Electronics & Communication Engineering (ECE)', 6, array['Digital Communication', 'Embedded Systems', 'Microwave Engineering', 'Optical Fiber Communication', 'CMOS Circuit Design']::text[]),
  ('Electronics & Communication Engineering (ECE)', 7, array['Wireless Communication', 'Internet of Things', 'RF and Microwave Systems', 'Professional Elective I', 'Project I']::text[]),
  ('Electronics & Communication Engineering (ECE)', 8, array['Professional Elective II', 'Professional Elective III', 'Entrepreneurship and Management', 'Project II', 'Seminar']::text[]),

  ('Electrical Engineering (EE)', 1, array['Engineering Mathematics I', 'Engineering Physics', 'Basic Electrical Engineering', 'Programming for Problem Solving', 'Engineering Graphics and Design']::text[]),
  ('Electrical Engineering (EE)', 2, array['Engineering Mathematics II', 'Engineering Chemistry', 'Basic Electronics Engineering', 'Workshop and Manufacturing Practice', 'Communication Skills']::text[]),
  ('Electrical Engineering (EE)', 3, array['Engineering Mathematics III', 'Network Theory', 'Electrical Machines I', 'Analog and Digital Electronics', 'Electromagnetic Field Theory']::text[]),
  ('Electrical Engineering (EE)', 4, array['Electrical Machines II', 'Signals and Systems', 'Power Systems I', 'Control Systems', 'Electrical Measurements']::text[]),
  ('Electrical Engineering (EE)', 5, array['Power Systems II', 'Power Electronics', 'Electrical Machines III', 'Microprocessors and Microcontrollers', 'Electrical Drives']::text[]),
  ('Electrical Engineering (EE)', 6, array['Switchgear and Protection', 'Power System Analysis', 'Renewable Energy Systems', 'Electric Vehicle Technology', 'High Voltage Engineering']::text[]),
  ('Electrical Engineering (EE)', 7, array['Smart Grid Technology', 'Power System Operation and Control', 'Energy Management', 'Professional Elective I', 'Project I']::text[]),
  ('Electrical Engineering (EE)', 8, array['Professional Elective II', 'Professional Elective III', 'Entrepreneurship and Management', 'Project II', 'Seminar']::text[]),

  ('Mechanical Engineering (ME)', 1, array['Engineering Mathematics I', 'Engineering Physics', 'Basic Electrical Engineering', 'Programming for Problem Solving', 'Engineering Graphics and Design']::text[]),
  ('Mechanical Engineering (ME)', 2, array['Engineering Mathematics II', 'Engineering Chemistry', 'Basic Electronics Engineering', 'Workshop and Manufacturing Practice', 'Communication Skills']::text[]),
  ('Mechanical Engineering (ME)', 3, array['Engineering Mathematics III', 'Engineering Mechanics', 'Strength of Materials', 'Thermodynamics', 'Manufacturing Processes']::text[]),
  ('Mechanical Engineering (ME)', 4, array['Fluid Mechanics', 'Theory of Machines', 'Applied Thermodynamics', 'Materials Science and Metallurgy', 'Machine Drawing']::text[]),
  ('Mechanical Engineering (ME)', 5, array['Heat Transfer', 'Machine Design I', 'Manufacturing Technology', 'Metrology and Measurements', 'Refrigeration and Air Conditioning']::text[]),
  ('Mechanical Engineering (ME)', 6, array['Machine Design II', 'Internal Combustion Engines', 'Production Planning and Control', 'Finite Element Methods', 'Automobile Engineering']::text[]),
  ('Mechanical Engineering (ME)', 7, array['Computer Aided Manufacturing', 'Mechatronics', 'Renewable Energy Systems', 'Professional Elective I', 'Project I']::text[]),
  ('Mechanical Engineering (ME)', 8, array['Professional Elective II', 'Professional Elective III', 'Entrepreneurship and Management', 'Project II', 'Seminar']::text[]),

  ('Civil Engineering (CE)', 1, array['Engineering Mathematics I', 'Engineering Physics', 'Basic Electrical Engineering', 'Programming for Problem Solving', 'Engineering Graphics and Design']::text[]),
  ('Civil Engineering (CE)', 2, array['Engineering Mathematics II', 'Engineering Chemistry', 'Basic Electronics Engineering', 'Workshop and Manufacturing Practice', 'Communication Skills']::text[]),
  ('Civil Engineering (CE)', 3, array['Engineering Mathematics III', 'Engineering Mechanics', 'Surveying', 'Building Materials and Construction', 'Strength of Materials']::text[]),
  ('Civil Engineering (CE)', 4, array['Structural Analysis I', 'Fluid Mechanics', 'Geotechnical Engineering I', 'Concrete Technology', 'Engineering Geology']::text[]),
  ('Civil Engineering (CE)', 5, array['Structural Analysis II', 'Geotechnical Engineering II', 'Transportation Engineering I', 'Environmental Engineering I', 'Design of Reinforced Concrete Structures']::text[]),
  ('Civil Engineering (CE)', 6, array['Design of Steel Structures', 'Transportation Engineering II', 'Environmental Engineering II', 'Hydrology and Water Resources', 'Construction Planning and Management']::text[]),
  ('Civil Engineering (CE)', 7, array['Foundation Engineering', 'Estimation and Costing', 'Remote Sensing and GIS', 'Professional Elective I', 'Project I']::text[]),
  ('Civil Engineering (CE)', 8, array['Professional Elective II', 'Professional Elective III', 'Entrepreneurship and Management', 'Project II', 'Seminar']::text[])
), subject_rows as (
  select
    semester.id as semester_id,
    subject.name,
    subject.ordinality::integer as sort_order
  from curriculum
  join public.pyq_branches as branch on branch.name = curriculum.branch_name
  join public.pyq_colleges as college on college.id = branch.college_id
  join public.pyq_universities as university on university.id = college.university_id
  join public.pyq_semesters as semester
    on semester.branch_id = branch.id
    and semester.name = 'Semester ' || curriculum.semester_number::text
  cross join lateral unnest(curriculum.subjects) with ordinality as subject(name, ordinality)
  where university.name = 'Bihar Engineering University (BEU), Patna'
)
insert into public.pyq_subjects (semester_id, name, sort_order)
select subject_rows.semester_id, subject_rows.name, subject_rows.sort_order
from subject_rows
where not exists (
  select 1
  from public.pyq_subjects as existing
  where existing.semester_id = subject_rows.semester_id
    and existing.name = subject_rows.name
);
