export const TELANGANA_DISTRICTS = [
  'Adilabad', 'Bhadradri Kothagudem', 'Hanumakonda', 'Hyderabad', 'Jagtial', 'Jangaon',
  'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy', 'Karimnagar', 'Khammam',
  'Kumuram Bheem Asifabad', 'Mahabubabad', 'Mahabubnagar', 'Mancherial', 'Medak',
  'Medchal-Malkajgiri', 'Mulugu', 'Nagarkurnool', 'Nalgonda', 'Narayanpet', 'Nirmal',
  'Nizamabad', 'Peddapalli', 'Rajanna Sircilla', 'Rangareddy', 'Sangareddy', 'Siddipet',
  'Suryapet', 'Vikarabad', 'Wanaparthy', 'Warangal', 'Yadadri Bhuvanagiri',
] as const;

export const ANDHRA_PRADESH_DISTRICTS = [
  'Alluri Sitharama Raju', 'Anakapalli', 'Ananthapuramu', 'Annamayya', 'Bapatla', 'Chittoor',
  'Dr. B.R. Ambedkar Konaseema', 'East Godavari', 'Eluru', 'Guntur', 'Kakinada', 'Krishna',
  'Kurnool', 'Nandyal', 'NTR', 'Palnadu', 'Parvathipuram Manyam', 'Prakasam',
  'Sri Potti Sriramulu Nellore', 'Sri Sathya Sai', 'Srikakulam', 'Tirupati', 'Visakhapatnam',
  'Vizianagaram', 'West Godavari', 'YSR Kadapa',
] as const;

export const STATES = ['Telangana', 'Andhra Pradesh'] as const;

export const DISTRICTS_BY_STATE: Record<string, readonly string[]> = {
  Telangana: TELANGANA_DISTRICTS,
  'Andhra Pradesh': ANDHRA_PRADESH_DISTRICTS,
};

export type District = typeof TELANGANA_DISTRICTS[number] | typeof ANDHRA_PRADESH_DISTRICTS[number];

export const MANDALS_BY_DISTRICT: Record<District, readonly string[]> = {
  Adilabad: ['Adilabad Rural', 'Adilabad Urban', 'Bela', 'Boath', 'Gudihatnoor', 'Ichoda', 'Jainad', 'Neradigonda', 'Tamsi', 'Utnoor'],
  'Bhadradri Kothagudem': ['Allapalli', 'Aswaraopeta', 'Bhadrachalam', 'Burgampahad', 'Dammapeta', 'Kothagudem', 'Manuguru', 'Palvancha', 'Sujathanagar', 'Yellandu'],
  Hanumakonda: ['Dharmasagar', 'Elkathurthy', 'Hanumakonda', 'Hasanparthy', 'Inavole', 'Kamalapur', 'Parkal', 'Shayampet'],
  Hyderabad: ['Amberpet', 'Asifnagar', 'Bahadurpura', 'Charminar', 'Golconda', 'Himayatnagar', 'Khairatabad', 'Musheerabad', 'Secunderabad', 'Shaikpet'],
  Jagtial: ['Dharmapuri', 'Jagtial', 'Jagtial Rural', 'Korutla', 'Metpalli', 'Raikal', 'Sarangapur', 'Velgatoor'],
  Jangaon: ['Devaruppula', 'Ghanpur (Station)', 'Jangaon', 'Kodakandla', 'Lingala Ghanpur', 'Narmetta', 'Palakurthi', 'Raghunathpalle', 'Zaffergadh'],
  'Jayashankar Bhupalpally': ['Bhupalpally', 'Chityal', 'Kataram', 'Mahadevpur', 'Malharrao', 'Mogullapalle', 'Regonda', 'Tekumatla'],
  'Jogulamba Gadwal': ['Alampur', 'Dharur', 'Gadwal', 'Itikyal', 'Maldakal', 'Manopad', 'Undavelli', 'Waddepally'],
  Kamareddy: ['Banswada', 'Bhiknoor', 'Domakonda', 'Jukkal', 'Kamareddy', 'Lingampet', 'Madnoor', 'Nagireddypet', 'Pitlam', 'Yellareddy'],
  Karimnagar: ['Choppadandi', 'Gangadhara', 'Ganneruvaram', 'Huzurabad', 'Jammikunta', 'Karimnagar', 'Kothapalli', 'Manakondur', 'Thimmapur'],
  Khammam: ['Bonakal', 'Chinthakani', 'Enkuru', 'Khammam Rural', 'Khammam Urban', 'Kallur', 'Kusumanchi', 'Madhira', 'Nelakondapalli', 'Sathupalli', 'Wyra'],
  'Kumuram Bheem Asifabad': ['Asifabad', 'Bejjur', 'Kagaznagar', 'Kerameri', 'Kouthala', 'Rebbena', 'Sirpur (T)', 'Tiryani', 'Wankidi'],
  Mahabubabad: ['Bayyaram', 'Dornakal', 'Garla', 'Gudur', 'Kesamudram', 'Kothaguda', 'Kuravi', 'Mahabubabad', 'Maripeda', 'Thorrur'],
  Mahabubnagar: ['Addakal', 'Balanagar', 'Bhoothpur', 'Devarkadra', 'Hanwada', 'Jadcherla', 'Koilkonda', 'Mahabubnagar Rural', 'Mahabubnagar Urban', 'Midjil'],
  Mancherial: ['Bellampalli', 'Chennur', 'Dandepalli', 'Hajipur', 'Jaipur', 'Jannaram', 'Luxettipet', 'Mancherial', 'Mandamarri', 'Naspur'],
  Medak: ['Alladurg', 'Chegunta', 'Havelighanpur', 'Kowdipally', 'Kulcharam', 'Medak', 'Narsapur', 'Papannapet', 'Ramayampet', 'Tekmal'],
  'Medchal-Malkajgiri': ['Alwal', 'Bachupally', 'Balanagar', 'Dundigal Gandimaisamma', 'Kapra', 'Keesara', 'Kukatpally', 'Malkajgiri', 'Medchal', 'Shamirpet', 'Uppal'],
  Mulugu: ['Eturnagaram', 'Govindaraopet', 'Kannaigudem', 'Mangapet', 'Mulugu', 'Tadvai', 'Venkatapur', 'Wazeed'],
  Nagarkurnool: ['Achampet', 'Amrabad', 'Balmoor', 'Bijinapally', 'Kalwakurthy', 'Kollapur', 'Nagarkurnool', 'Peddakothapally', 'Telkapally', 'Vangoor'],
  Nalgonda: ['Chandur', 'Chityal', 'Devarakonda', 'Haliya', 'Miryalaguda', 'Munugode', 'Nalgonda', 'Nakrekal', 'Narketpally', 'Nidamanur', 'Thipparthy'],
  Narayanpet: ['Damaragidda', 'Dhanwada', 'Kosgi', 'Maddur', 'Makthal', 'Marikal', 'Narayanpet', 'Utkoor'],
  Nirmal: ['Bhainsa', 'Dilawarpur', 'Kaddam', 'Kuntala', 'Laxmanchanda', 'Mamda', 'Mudhole', 'Nirmal', 'Soan', 'Tanur'],
  Nizamabad: ['Armoor', 'Bheemgal', 'Bodhan', 'Dichpally', 'Jakranpally', 'Kotgiri', 'Makloor', 'Nandipet', 'Nizamabad North', 'Nizamabad South', 'Yedpally'],
  Peddapalli: ['Anthargaon', 'Dharmaram', 'Eligaid', 'Julapalli', 'Kamanpur', 'Manthani', 'Odela', 'Palakurthy', 'Peddapalli', 'Ramagiri', 'Sultanabad'],
  'Rajanna Sircilla': ['Chandurthi', 'Gambhiraopet', 'Illanthakunta', 'Konaraopet', 'Mustabad', 'Rajanna Sircilla', 'Rudrangi', 'Sircilla', 'Thangallapalli', 'Vemulawada'],
  Rangareddy: ['Chevella', 'Ibrahimpatnam', 'Kandukur', 'Maheshwaram', 'Moinabad', 'Rajendranagar', 'Shabad', 'Shamshabad', 'Shankarpally', 'Yacharam'],
  Sangareddy: ['Ameenpur', 'Andole', 'Gummadidala', 'Hathnoora', 'Jinnaram', 'Kandi', 'Kondapur', 'Narayankhed', 'Patancheru', 'Sangareddy', 'Sadasivpet', 'Zaheerabad'],
  Siddipet: ['Cherial', 'Dubbak', 'Gajwel', 'Husnabad', 'Jagdevpur', 'Markook', 'Mirdoddi', 'Nangnoor', 'Siddipet Rural', 'Siddipet Urban', 'Thoguta'],
  Suryapet: ['Huzurnagar', 'Kodad', 'Mattampally', 'Mellachervu', 'Mothey', 'Munagala', 'Nadigudem', 'Neredcherla', 'Suryapet', 'Thungathurthy', 'Tirumalagiri'],
  Vikarabad: ['Bantwaram', 'Basheerabad', 'Dharur', 'Doma', 'Kodangal', 'Kulkacherla', 'Marpalle', 'Pargi', 'Pudur', 'Tandur', 'Vikarabad', 'Yalal'],
  Wanaparthy: ['Atmakur', 'Ghanpur', 'Kothakota', 'Pangal', 'Pebbair', 'Revally', 'Srirangapur', 'Veepangandla', 'Wanaparthy'],
  Warangal: ['Geesugonda', 'Inavole', 'Khila Warangal', 'Narsampet', 'Parvathagiri', 'Raiparthy', 'Sangem', 'Warangal', 'Wardhannapet'],
  'Yadadri Bhuvanagiri': ['Alair', 'Atmakur (M)', 'Bibinagar', 'Bhongir', 'Choutuppal', 'Mothkur', 'Pochampalle', 'Rajapet', 'Ramannapet', 'Yadagirigutta'],
  'Alluri Sitharama Raju': ['Ananthagiri', 'Araku Valley', 'Chintapalli', 'Dumbriguda', 'G. Madugula', 'G. K. Veedhi', 'Hukumpeta', 'Koyyuru', 'Munchingiputtu', 'Paderu', 'Pedabayalu'],
  Anakapalli: ['Anakapalli', 'Chodavaram', 'Devarapalli', 'Elamanchili', 'Madugula', 'Narsipatnam', 'Payakaraopeta', 'Rambilli', 'Sabbavaram'],
  Ananthapuramu: ['Anantapur', 'Atmakur', 'Gooty', 'Guntakal', 'Kalyandurg', 'Rayadurg', 'Singanamala', 'Tadipatri', 'Uravakonda', 'Yadiki'],
  Annamayya: ['Kalikiri', 'Madanapalle', 'Nimmanapalle', 'Pileru', 'Punganur', 'Rajampet', 'Rayachoti', 'Thamballapalle', 'Vayalpad'],
  Bapatla: ['Addanki', 'Bapatla', 'Chirala', 'Karlapalem', 'Martur', 'Parchur', 'Repalle', 'Tsundur', 'Vemuru'],
  Chittoor: ['Chittoor', 'Gangadhara Nellore', 'Gudipala', 'Irala', 'Palamaner', 'Puthalapattu', 'Srikalahasti', 'Thavanampalle', 'Yadamarri'],
  'Dr. B.R. Ambedkar Konaseema': ['Amalapuram', 'Ambajipeta', 'Atreyapuram', 'Kothapeta', 'Mummidivaram', 'P. Gannavaram', 'Razole', 'Ramachandrapuram', 'Uppalaguptam'],
  'East Godavari': ['Anaparthi', 'Biccavole', 'Gokavaram', 'Kadiam', 'Korukonda', 'Rajanagaram', 'Rajamahendravaram Rural', 'Rangampeta', 'Seethanagaram'],
  Eluru: ['Chintalapudi', 'Denduluru', 'Eluru', 'Jangareddigudem', 'Kaikaluru', 'Nuzvid', 'Polavaram', 'Tadepalligudem'],
  Guntur: ['Guntur East', 'Guntur West', 'Mangalagiri', 'Medikonduru', 'Pedakakani', 'Prathipadu', 'Tadikonda', 'Tenali', 'Thullur'],
  Kakinada: ['Gandepalle', 'Jaggampeta', 'Kakinada Rural', 'Kakinada Urban', 'Peddapuram', 'Pithapuram', 'Samalkota', 'Tuni', 'Thallarevu'],
  Krishna: ['Avanigadda', 'Bantumilli', 'Gudivada', 'Machilipatnam', 'Pamarru', 'Pedana', 'Ghantasala', 'Movva', 'Nandivada'],
  Kurnool: ['Adoni', 'Alur', 'Kallur', 'Kodumur', 'Kurnool', 'Mantralayam', 'Pattikonda', 'Yemmiganur'],
  Nandyal: ['Allagadda', 'Atmakur', 'Banaganapalle', 'Dhone', 'Koilkuntla', 'Nandyal', 'Srisailam', 'Uyyalawada'],
  NTR: ['A. Konduru', 'Gampalagudem', 'Jaggayyapeta', 'Mylavaram', 'Nandigama', 'Tiruvuru', 'Vijayawada Rural', 'Vijayawada Urban'],
  Palnadu: ['Chilakaluripet', 'Gurazala', 'Macherla', 'Narasaraopet', 'Piduguralla', 'Sattenapalli', 'Vinukonda'],
  'Parvathipuram Manyam': ['Gummalakshmipuram', 'Jiyyammavalasa', 'Kurupam', 'Palakonda', 'Parvathipuram', 'Salur', 'Seethampeta'],
  Prakasam: ['Addanki', 'Darsi', 'Giddalur', 'Kandukur', 'Kanigiri', 'Markapur', 'Ongole', 'Podili'],
  'Sri Potti Sriramulu Nellore': ['Atmakur', 'Gudur', 'Kavali', 'Kovur', 'Nellore Rural', 'Nellore Urban', 'Sullurpeta', 'Udayagiri', 'Venkatagiri'],
  'Sri Sathya Sai': ['Dharmavaram', 'Gorantla', 'Hindupur', 'Kadiri', 'Lepakshi', 'Madakasira', 'Penukonda', 'Puttaparthi'],
  Srikakulam: ['Amadalavalasa', 'Ichchapuram', 'Narasannapeta', 'Palasa', 'Pathapatnam', 'Sompeta', 'Srikakulam', 'Tekkali'],
  Tirupati: ['Chandragiri', 'Renigunta', 'Srikalahasti', 'Sullurpeta', 'Tirupati Rural', 'Tirupati Urban', 'Vadamalapeta', 'Yerpedu'],
  Visakhapatnam: ['Anandapuram', 'Bheemunipatnam', 'Gajuwaka', 'Padmanabham', 'Pendurthi', 'Visakhapatnam Rural', 'Visakhapatnam Urban'],
  Vizianagaram: ['Bobbili', 'Cheepurupalli', 'Gajapathinagaram', 'Nellimarla', 'Rajam', 'Srungavarapukota', 'Vizianagaram'],
  'West Godavari': ['Achanta', 'Akividu', 'Bhimavaram', 'Narasapuram', 'Palakollu', 'Tadepalligudem', 'Tanuku', 'Undi'],
  'YSR Kadapa': ['Badvel', 'Jammalamadugu', 'Kadapa', 'Kamalapuram', 'Mydukur', 'Proddatur', 'Pulivendula', 'Rajampet'],
};

export function getMandalsForDistrict(district: string): readonly string[] {
  return MANDALS_BY_DISTRICT[district as District] ?? [];
}
