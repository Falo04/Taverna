//! A new type for servings, which is always positive and in the range of 1 and 999

use galvyn::rorm::FieldType;
use galvyn::rorm::Row;
use galvyn::rorm::conditions::Value;
use galvyn::rorm::db::row::RowError;
use galvyn::rorm::db::row::RowIndex;
use galvyn::rorm::db::sql::value::NullType;
use galvyn::rorm::fields::traits::Array;
use galvyn::rorm::fields::traits::FieldColumns;

/// A new type for servings, which is always positive and in the range of 1 and 999
#[derive(Debug, Clone, Copy)]
pub struct Servings(i16);

impl Servings {
    /// Creates a new [`Self`] and also checks if it is in the range of 1 and 999
    pub fn new(servings: i16) -> Result<Self, ServingsError> {
        if !(1..=999).contains(&servings) {
            return Err(ServingsError::Range);
        }
        Ok(Self(servings))
    }

    /// Returns the value of the [`Servings`]
    pub fn get(&self) -> i16 {
        self.0
    }
}

/// Error for the [`Servings`] type
#[derive(Debug, thiserror::Error)]
pub enum ServingsError {
    /// Servings must be a positive, finite number
    #[error("Servings must be in the range of 1 and 999")]
    Range,
}

impl FieldType for Servings {
    type Columns = Array<1>;
    const NULL: FieldColumns<Self, NullType> = [NullType::I16];

    fn into_values<'a>(self) -> FieldColumns<Self, Value<'a>> {
        [Value::I16(self.0)]
    }

    fn as_values(&self) -> FieldColumns<Self, Value<'_>> {
        [Value::I16(self.0)]
    }

    fn decode(row: &Row, index: usize) -> Result<Self, RowError<'static>> {
        let value: i16 = row.get(index)?;
        Self::new(value).map_err(|_| RowError::Decode {
            index: RowIndex::Position(index),
            source: "Servings must be in the range of 1 and 999".into(),
        })
    }

    type GetNames = <i16 as FieldType>::GetNames;
    type GetAnnotations = <i16 as FieldType>::GetAnnotations;
}
