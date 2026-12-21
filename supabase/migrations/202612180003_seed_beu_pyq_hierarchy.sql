-- Seed Bihar Engineering University and its affiliated colleges, branches, and semesters.
-- Safe to re-run: child rows are checked within their parent IDs before insertion.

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
    select 1
    from public.pyq_colleges as existing
    where existing.university_id = uni.id
      and existing.name = colleges.name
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
    select 1
    from public.pyq_branches as existing
    where existing.college_id = colleges.id
      and existing.name = branches.name
  );

insert into public.pyq_semesters (branch_id, name, sort_order)
select branches.id, semesters.name, semesters.sort_order
from public.pyq_branches as branches
join public.pyq_colleges as colleges on colleges.id = branches.college_id
join public.pyq_universities as uni on uni.id = colleges.university_id
cross join (values
  ('Semester 1', 1),
  ('Semester 2', 2),
  ('Semester 3', 3),
  ('Semester 4', 4),
  ('Semester 5', 5),
  ('Semester 6', 6),
  ('Semester 7', 7),
  ('Semester 8', 8)
) as semesters(name, sort_order)
where uni.name = 'Bihar Engineering University (BEU), Patna'
  and not exists (
    select 1
    from public.pyq_semesters as existing
    where existing.branch_id = branches.id
      and existing.name = semesters.name
  );
