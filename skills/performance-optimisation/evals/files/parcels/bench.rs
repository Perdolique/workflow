pub mod labels;

use labels::{labels, Customer};
use std::hint::black_box;
use std::time::Instant;

fn main() {
    let args: Vec<u32> = std::env::args()
        .skip(1)
        .map(|s| s.parse().unwrap())
        .collect();
    let (size, distinct, repeats) = (args[0], args[1], args[2]);
    assert!(distinct > 0 && distinct <= size && repeats > 0);
    let names: Vec<_> = (0..size).map(|id| format!("Name {id}")).collect();
    let mut customers: Vec<_> = (0..size)
        .map(|id| Customer {
            id: 3 * id + 7,
            name: &names[id as usize],
            address: "Main Street",
        })
        .collect();
    let mut orders = Vec::new();
    let mut expected = Vec::new();
    for i in 0..size {
        let order = (i + 1) % size + 1;
        let customer = (size - 1 - i % distinct) as usize;
        orders.push((order, customers[customer].id));
        expected.push((order, names[customer].as_str()));
    }
    assert_eq!(labels(&orders, &customers), expected);
    customers.rotate_left(size as usize / 2);
    assert_eq!(labels(&orders, &customers), expected);
    let start = Instant::now();
    for _ in 0..repeats {
        black_box(labels(black_box(&orders), black_box(&customers)));
    }
    println!("{}", start.elapsed().as_nanos() / u128::from(repeats));
}
