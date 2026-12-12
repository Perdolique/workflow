pub struct Customer<'a> {
    pub id: u32,
    pub name: &'a str,
    pub address: &'a str,
}

pub fn preview(name: Option<&str>) -> &str {
    name.unwrap()
}

pub fn labels<'a>(orders: &[(u32, u32)], customers: &[Customer<'a>]) -> Vec<(u32, &'a str)> {
    orders
        .iter()
        .map(|&(order_id, customer_id)| {
            let customer = customers.iter().find(|c| c.id == customer_id).unwrap();
            (order_id, customer.name)
        })
        .collect()
}
