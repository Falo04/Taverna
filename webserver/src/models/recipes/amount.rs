//! A new type for amounts, which is always positive

use galvyn::rorm::conditions::Value;
use galvyn::rorm::db::row::RowError;
use galvyn::rorm::db::row::RowIndex;
use galvyn::rorm::db::sql::value::NullType;
use galvyn::rorm::fields::traits::Array;
use galvyn::rorm::fields::traits::FieldColumns;
use galvyn::rorm::fields::traits::FieldType;

#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
pub struct Amount(f64);

impl Amount {
    /// Creates a new [`Self`] and also checks if is a positive value
    pub fn new(amount: f64) -> Result<Self, AmountError> {
        if !(amount.is_finite() && amount > 0.0) {
            return Err(AmountError::NotPositive);
        }
        Ok(Self(amount))
    }

    /// Returns the inner tpye
    pub fn get(&self) -> f64 {
        self.0
    }
}

/// Error for the [`Amount`] type
#[derive(Debug, thiserror::Error)]
pub enum AmountError {
    /// Amount must be a positive, finite number
    #[error("amount must be a positive, finite number")]
    NotPositive,
}

impl FieldType for Amount {
    type Columns = Array<1>;

    const NULL: FieldColumns<Self, NullType> = [NullType::F64];

    fn into_values<'a>(self) -> FieldColumns<Self, Value<'a>> {
        [Value::F64(self.0)]
    }

    fn as_values(&self) -> FieldColumns<Self, Value<'_>> {
        [Value::F64(self.0)]
    }

    fn decode(
        row: &galvyn::rorm::Row,
        index: usize,
    ) -> Result<Self, galvyn::rorm::db::row::RowError<'static>> {
        let value: f64 = row.get(index)?;
        Self::new(value).map_err(|err| match err {
            AmountError::NotPositive => RowError::Decode {
                index: RowIndex::Position(index),
                source: format!("Value is not positive: {value}").into(),
            },
        })
    }

    type GetNames = <f64 as FieldType>::GetNames;

    type GetAnnotations = <f64 as FieldType>::GetAnnotations;
}
