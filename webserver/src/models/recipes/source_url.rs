//! New type for [`SourceUrl`], which imports a recipe

use std::borrow::Cow;

use galvyn::rorm::FieldType;
use galvyn::rorm::Row;
use galvyn::rorm::conditions::Value;
use galvyn::rorm::db::row::RowError;
use galvyn::rorm::db::row::RowIndex;
use galvyn::rorm::db::sql::value::NullType;
use galvyn::rorm::fields::traits::Array;
use galvyn::rorm::fields::traits::FieldColumns;
use serde::Serialize;
use url::Host;
use url::Url;

#[derive(Debug, Clone, Serialize)]
pub struct SourceUrl(Url);

impl SourceUrl {
    /// Checks that the url uses https and its host is a domain, not an ip address
    pub fn new(url: Url) -> Result<Self, SourceUrlError> {
        if url.scheme() != "https" {
            return Err(SourceUrlError::NoHttps);
        }
        if !matches!(url.host(), Some(Host::Domain(_))) {
            return Err(SourceUrlError::NoDomain);
        }
        Ok(Self(url))
    }

    /// Returns the inner type
    pub fn into_inner(self) -> Url {
        self.0
    }
}

#[derive(Debug, thiserror::Error)]
pub enum SourceUrlError {
    /// Only https urls are allowed
    #[error("source url must use https")]
    NoHttps,
    /// The host must be a domain, not an ip address
    #[error("source url must use a domain, not an ip address")]
    NoDomain,
}

impl FieldType for SourceUrl {
    type Columns = Array<1>;

    const NULL: FieldColumns<Self, NullType> = [NullType::String];

    fn into_values<'a>(self) -> FieldColumns<Self, Value<'a>> {
        [Value::String(Cow::Owned(String::from(self.0)))]
    }

    fn as_values(&self) -> FieldColumns<Self, Value<'_>> {
        [Value::String(Cow::Borrowed(self.0.as_str()))]
    }

    fn decode(row: &Row, index: usize) -> Result<Self, RowError<'static>> {
        let value: String = row.get(index)?;
        Url::parse(&value)
            .map(Self)
            .map_err(|err| RowError::Decode {
                index: RowIndex::Position(index),
                source: format!("Invalid source url '{value}': {err}").into(),
            })
    }

    type GetNames = <String as FieldType>::GetNames;

    type GetAnnotations = <String as FieldType>::GetAnnotations;
}
