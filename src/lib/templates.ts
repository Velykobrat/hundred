import { cloneDocument } from "./collection";
import { decodeDocument, type Document } from "./document";
import type { Language } from "./i18n";
import type { Node } from "../types/node";
import type { IconName } from "../components/Icon";

export type TemplateCategory = "personal" | "work" | "finance" | "learning";
type Spec = { uk: string; en: string; children?: Spec[]; value?: number; unit?: "money" | "hours" };
type Definition = { id: string; category: TemplateCategory; description: [string, string]; root: Spec };
export type Template = { id: string; category: TemplateCategory; description: string; icon: IconName; accent: string; document: Document };
const templateIdentity: Record<string, { icon: IconName; accent: string }> = {
  life: { icon: "heart", accent: "rose" },
  "monthly-budget": { icon: "wallet", accent: "blue" },
  project: { icon: "project", accent: "violet" },
  company: { icon: "people", accent: "amber" },
  "study-plan": { icon: "book", accent: "green" },
  week: { icon: "calendar", accent: "mint" },
  trip: { icon: "pin", accent: "sky" },
  goals: { icon: "target", accent: "pink" },
};
const s = (uk: string, en: string, ...children: Spec[]): Spec => ({ uk, en, children });
const m = (uk: string, en: string, value: number, unit: "money" | "hours", ...children: Spec[]): Spec => ({ uk, en, value, unit, children });
const definitions: Definition[] = [
  { id: "life", category: "personal", description: ["Допомагає побачити основні сфери життя та деталізувати кожну окремо.", "See the main areas of your life and break each one down further."], root: s("Моє життя", "My life",
    s("Робота", "Work", s("Основна робота", "Main job", s("Поточні задачі", "Current tasks"), s("Розвиток у професії", "Professional development")), s("Власні проєкти", "Personal projects", s("Активні", "Active"), s("Майбутні", "Future")), s("Кар'єрні цілі", "Career goals")),
    s("Навчання", "Learning", s("Формальна освіта", "Formal education", s("Предмети", "Subjects"), s("Завдання", "Assignments")), s("Самоосвіта", "Self-study", s("Курси", "Courses"), s("Книги", "Books")), s("Навички", "Skills")),
    s("Здоров'я", "Health", s("Фізична форма", "Fitness", s("Тренування", "Training"), s("Активність", "Activity")), s("Харчування", "Nutrition"), s("Відновлення", "Recovery", s("Сон", "Sleep"), s("Відпочинок", "Rest"))),
    s("Фінанси", "Finance", s("Доходи", "Income"), s("Обов'язкові витрати", "Essential expenses"), s("Заощадження", "Savings"), s("Інвестиції", "Investments")),
    s("Стосунки", "Relationships", s("Родина", "Family"), s("Партнер", "Partner"), s("Друзі", "Friends"), s("Соціальне коло", "Community")),
    s("Дім", "Home", s("Побут", "Household"), s("Покупки", "Shopping"), s("Покращення", "Improvements")), s("Відпочинок", "Leisure", s("Хобі", "Hobbies"), s("Подорожі", "Travel"), s("Розваги", "Entertainment"))) },
  { id: "monthly-budget", category: "finance", description: ["Готовий приклад розподілу місячного бюджету з категоріями витрат і заощаджень.", "A ready-made monthly budget with spending and savings categories."], root: m("Місячний бюджет", "Monthly budget",100000,"money",
    m("Житло","Housing",25000,"money",m("Оренда / кредит","Rent / mortgage",20000,"money"),m("Комунальні","Utilities",4000,"money"),m("Інтернет / зв'язок","Internet / phone",1000,"money")),
    m("Харчування","Food",18000,"money",m("Продукти","Groceries",13000,"money"),m("Кафе / доставка","Dining / delivery",5000,"money")),
    m("Транспорт","Transport",8000,"money",m("Паливо / проїзд","Fuel / fares",6000,"money"),m("Обслуговування","Maintenance",2000,"money")),
    m("Здоров'я","Health",6000,"money",m("Ліки","Medicine",2000,"money"),m("Спорт / лікарі","Fitness / doctors",4000,"money")),
    m("Сім'я","Family",8000,"money",m("Спільні витрати","Shared expenses",5000,"money"),m("Подарунки / допомога","Gifts / support",3000,"money")),
    m("Розвиток","Development",7000,"money",m("Навчання","Education",5000,"money"),m("Книги / сервіси","Books / services",2000,"money")),m("Відпочинок","Leisure",5000,"money"),m("Заощадження","Savings",15000,"money"),m("Інше","Other",8000,"money")) },
  { id:"project",category:"work",description:["Структура проєкту від мети до запуску, включно з окремим вимірюваним бюджетом.","A project structure from goal to launch, including a measured budget."],root:s("Проєкт","Project",
    s("Мета","Goal",s("Проблема","Problem"),s("Результат","Outcome"),s("Критерії успіху","Success criteria")),
    s("Планування","Planning",s("Вимоги","Requirements"),s("Обсяг робіт","Scope"),s("Ризики","Risks"),s("Ресурси","Resources")),
    s("Робота","Work",s("Дизайн","Design",s("Концепція","Concept"),s("Макети","Mockups")),s("Реалізація","Implementation",s("Основна функціональність","Core functionality"),s("Інтеграції","Integrations")),s("Тестування","Testing",s("Функціональне","Functional"),s("Користувацьке","User testing"))),
    m("Бюджет","Budget",100000,"money",m("Дизайн","Design",20000,"money"),m("Розробка","Development",55000,"money"),m("Тестування","Testing",10000,"money"),m("Запуск","Launch",10000,"money"),m("Резерв","Reserve",5000,"money")),
    s("Запуск","Launch",s("Підготовка","Preparation"),s("Публікація","Publication"),s("Комунікація","Communication")),s("Після запуску","After launch",s("Аналітика","Analytics"),s("Зворотний зв'язок","Feedback"),s("Наступна версія","Next version"))) },
  { id:"company",category:"work",description:["Покажи структуру компанії або команди й додай вимірювані ресурси там, де це потрібно.","Map a company or team structure and add measured resources where they matter."],root:s("Компанія","Company",
    s("Управління","Management",s("Стратегія","Strategy"),s("Операційне управління","Operations management"),s("Фінанси","Finance")),
    s("Продукт","Product",s("Product Management","Product Management"),s("Design","Design"),s("Research","Research")),
    s("Розробка","Development",s("Frontend","Frontend"),s("Backend","Backend"),s("QA","QA"),s("Infrastructure","Infrastructure")),
    s("Маркетинг","Marketing",s("Контент","Content",s("Соціальні мережі","Social media"),s("Блог","Blog")),s("Реклама","Advertising"),s("Бренд","Brand")),
    s("Продажі","Sales",s("Нові клієнти","New clients"),s("Робота з лідами","Leads"),s("Customer Success","Customer Success")),
    s("Люди","People",s("Найм","Hiring"),s("Адаптація","Onboarding"),s("Розвиток команди","Team development")),
    m("Операційний бюджет","Operating budget",500000,"money",m("Команда","Team",300000,"money"),m("Інфраструктура","Infrastructure",60000,"money"),m("Маркетинг","Marketing",80000,"money"),m("Сервіси","Services",30000,"money"),m("Резерв","Reserve",30000,"money"))) },
  { id:"study-plan",category:"learning",description:["Організуй предмети, практику, контроль і тижневий ресурс часу в одній структурі.","Organize subjects, practice, assessment, and weekly study time in one structure."],root:s("Навчальний план","Study plan",
    s("Предмети","Subjects",...[1,2,3].map(i=>s(`Предмет ${i}`,`Subject ${i}`,s("Теорія","Theory"),s("Практика","Practice"),s("Підсумкова робота","Final assignment")))),
    s("Самостійна робота","Self-study",s("Конспекти","Notes"),s("Література","Reading"),s("Повторення","Review")),
    s("Практика","Practice",s("Лабораторні роботи","Labs"),s("Проєкти","Projects"),s("Тренувальні завдання","Exercises")),
    s("Контроль","Assessment",s("Поточні роботи","Coursework"),s("Іспити","Exams"),s("Дедлайни","Deadlines")),
    m("Навчальний час","Study time",40,"hours",m("Лекції","Lectures",10,"hours"),m("Практика","Practice",10,"hours"),m("Самостійна робота","Self-study",12,"hours"),m("Повторення","Review",5,"hours"),m("Резерв","Reserve",3,"hours"))) },
  { id:"week",category:"personal",description:["Побач, як розподіляються 168 годин тижня і скільки часу залишається вільним.","See how your 168-hour week is allocated and how much time remains."],root:m("Тиждень","Week",168,"hours",
    m("Сон","Sleep",56,"hours",m("8 год × 7 днів","8 h × 7 days",56,"hours")),m("Робота","Work",40,"hours",m("Основна робота","Main job",35,"hours"),m("Організаційні справи","Administration",5,"hours")),
    m("Навчання","Study",14,"hours",m("Теорія","Theory",6,"hours"),m("Практика","Practice",6,"hours"),m("Повторення","Review",2,"hours")),
    m("Родина / стосунки","Family / relationships",21,"hours",m("Спільний час","Time together",14,"hours"),m("Побут / справи","Household",7,"hours")),
    m("Особистий час","Personal time",12,"hours",m("Спорт","Exercise",4,"hours"),m("Хобі","Hobbies",4,"hours"),m("Відпочинок","Rest",4,"hours"))) },
  { id:"trip",category:"personal",description:["Збери маршрут, підготовку, речі та бюджет подорожі в одному цілому.","Keep your route, preparation, packing, and travel budget in one whole."],root:s("Подорож","Trip",
    s("Напрямок","Destination",s("Країна / місто","Country / city"),s("Дати","Dates"),s("Тривалість","Duration")),s("Транспорт","Transport",s("Туди","Outbound"),s("Назад","Return"),s("Місцевий транспорт","Local transport")),
    s("Проживання","Accommodation",s("Варіанти","Options"),s("Бронювання","Booking"),s("Адреса / заселення","Address / check-in")),
    s("План","Plan",s("День 1","Day 1",s("Ранок","Morning"),s("День","Afternoon"),s("Вечір","Evening")),s("День 2","Day 2"),s("День 3","Day 3")),
    s("Речі","Packing",s("Документи","Documents"),s("Одяг","Clothes"),s("Техніка","Electronics"),s("Аптечка","First aid")),
    s("Підготовка","Preparation",s("Квитки","Tickets"),s("Страхування","Insurance"),s("Інтернет / SIM","Internet / SIM"),s("Валюта","Currency")),
    m("Бюджет","Budget",50000,"money",m("Транспорт","Transport",15000,"money"),m("Проживання","Accommodation",15000,"money"),m("Харчування","Food",8000,"money"),m("Розваги","Entertainment",5000,"money"),m("Покупки","Shopping",3000,"money"),m("Резерв","Reserve",4000,"money"))) },
  { id:"goals",category:"personal",description:["Перетвори великі особисті цілі на зрозумілі напрями й наступні кроки.","Turn broad personal goals into clear areas and next steps."],root:s("Особисті цілі","Personal goals",
    s("Здоров'я","Health",s("Фізична форма","Fitness",s("Регулярні тренування","Regular exercise"),s("Більше руху","Move more")),s("Харчування","Nutrition"),s("Сон","Sleep")),
    s("Кар'єра","Career",s("Професійна ціль","Career goal"),s("Нові навички","New skills",s("Навичка 1","Skill 1"),s("Навичка 2","Skill 2")),s("Портфоліо / результати","Portfolio / results")),
    s("Фінанси","Finance",s("Збільшити дохід","Increase income"),s("Резерв","Emergency fund"),s("Закрити борги","Pay off debts"),s("Інвестиції","Investments")),
    s("Освіта","Education",s("Завершити навчання","Complete studies"),s("Курси","Courses"),s("Самоосвіта","Self-study")),
    s("Стосунки","Relationships",s("Родина","Family"),s("Партнер","Partner"),s("Друзі","Friends")),
    s("Особистий розвиток","Personal growth",s("Читання","Reading"),s("Новий досвід","New experiences"),s("Самодисципліна","Self-discipline")),
    s("Відпочинок","Leisure",s("Подорож","Travel"),s("Хобі","Hobbies"),s("Час для себе","Time for yourself"))) },
];

export function getTemplates(language: Language): Template[] {
  return definitions.map(definition => {
    let index = 0;
    function build(spec: Spec): Node {
      const id = `template-${definition.id}-${index++}`;
      const children = (spec.children ?? []).map(build);
      const name = language === "uk" ? spec.uk : spec.en;
      return spec.value === undefined
        ? { id, name, mode: "structural", weight: 1, children }
        : { id, name, mode: "measured", value: spec.value, unit: spec.unit === "hours" ? (language === "uk" ? "год" : "h") : (language === "uk" ? "грн" : "UAH"), children };
    }
    const root = build(definition.root);
    const document = decodeDocument(JSON.stringify({ version: 3, root, pathIds: [root.id] }));
    return { id: definition.id, category: definition.category, description: definition.description[language === "uk" ? 0 : 1], ...templateIdentity[definition.id], document };
  });
}

export function cloneTemplate(template: Template, nextId: () => string, reserved?: Set<string>): Document {
  return cloneDocument(template.document, nextId, undefined, reserved);
}
